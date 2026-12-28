
import { Router } from "express";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import rateLimit from "express-rate-limit";
import { auth } from "../middleware/auth.js";
import { Exhibit } from "../models/index.js";
import { Payment } from "../models/Payment.js";
import {
  VISITOR_PASS,
  getTestCredentials,
  validCheckoutSignature,
  isCapturedPayment,
  razorpayClient,
} from "../services/razorpayService.js";

const router = Router();

const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const limit = (max) =>
  rateLimit({
    windowMs: 60_000,
    limit: max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator: (req) => req.user.id,
    message: {
      message: "Too many payment requests. Please try again in a minute.",
    },
  });

router.use(auth, (req, res, next) => {
  if (req.user.role !== "visitor") {
    return res.status(403).json({ message: "Visitor access required" });
  }

  res.set("Cache-Control", "no-store");
  next();
});

const publicPayment = (record) => ({
  id: String(record._id),
  product: record.product,
  quantity: record.quantity,
  exhibits: (record.exhibits || []).map((item) => ({
    exhibitId: String(item.exhibit),
    title: item.title,
    // Stored in paise; the frontend can divide by 100 for display.
    price: item.price,
  })),
  amount: record.amount,
  currency: record.currency,
  mode: record.mode,
  orderId: record.orderId,
  paymentId: record.paymentId,
  status: record.status,
  createdAt: record.createdAt,
  paidAt: record.paidAt,
});

function requireGateway(req, res, next) {
  const credentials = getTestCredentials();

  if (!credentials) {
    return res.status(503).json({
      message:
        "Razorpay test mode has not been configured. Contact the administrator.",
    });
  }

  req.gateway = razorpayClient(credentials);
  req.gatewayCredentials = credentials;
  next();
}

async function gatewayCall(res, operation) {
  try {
    return await operation();
  } catch {
    res.status(502).json({
      message:
        "Razorpay is temporarily unavailable. Please check payment status before retrying.",
    });
    return null;
  }
}

const findOwned = (req) =>
  Payment.findOne({
    _id: req.params.id,
    user: req.user._id,
    mode: "test",
  });

async function markPaid(record, paymentId) {
  const updated = await Payment.findOneAndUpdate(
    {
      _id: record._id,
      user: record.user,
      status: "pending",
    },
    {
      $set: {
        status: "paid",
        paymentId,
        paidAt: new Date(),
      },
    },
    { new: true }
  );

  if (updated) return updated;

  const existing = await Payment.findOne({
    _id: record._id,
    user: record.user,
    status: "paid",
    paymentId,
  });

  return existing || null;
}

router.get("/config", (req, res) => {
  res.json({
    ...VISITOR_PASS,
    mode: "test",
    available: Boolean(getTestCredentials()),
  });
});

router.get(
  "/history",
  asyncRoute(async (req, res) => {
    const filter = {
      user: req.user._id,
      mode: "test",
    };

    const [records, totals] = await Promise.all([
      Payment.find(filter).sort({ createdAt: -1 }).limit(30).lean(),

      Payment.aggregate([
        {
          $match: {
            ...filter,
            status: "paid",
          },
        },
        {
          $group: {
            _id: null,
            paidOrders: { $sum: 1 },
            passes: { $sum: { $ifNull: ["$quantity", 0] } },
            exhibitsPurchased: {
              $sum: {
                $size: { $ifNull: ["$exhibits", []] },
              },
            },
            totalAmount: { $sum: "$amount" },
          },
        },
      ]),
    ]);

    const {
      paidOrders = 0,
      passes = 0,
      exhibitsPurchased = 0,
      totalAmount = 0,
    } = totals[0] || {};

    res.json({
      payments: records.map(publicPayment),
      summary: {
        paidOrders,
        passes,
        exhibitsPurchased,
        totalAmount,
      },
    });
  })
);

// Create an order using exhibit IDs.
// Prices are always read from MongoDB, never accepted from the browser.
router.post(
  "/orders",
  limit(10),
  requireGateway,
  asyncRoute(async (req, res) => {
    const { exhibitIds } = req.body || {};

    if (
      !Array.isArray(exhibitIds) ||
      exhibitIds.length < 1 ||
      exhibitIds.length > 20
    ) {
      return res.status(400).json({
        message: "Select between 1 and 20 exhibits.",
      });
    }

    const ids = exhibitIds.map((id) =>
      typeof id === "string" ? id.trim() : ""
    );

    if (
      ids.some((id) => !mongoose.isValidObjectId(id)) ||
      new Set(ids).size !== ids.length
    ) {
      return res.status(400).json({
        message: "Invalid or duplicate exhibit selection.",
      });
    }

    const foundExhibits = await Exhibit.find({
      _id: { $in: ids },
    })
      .select("_id title price isPaid")
      .lean();

    if (foundExhibits.length !== ids.length) {
      return res.status(400).json({
        message: "One or more selected exhibits could not be found.",
      });
    }

    const exhibitMap = new Map(
      foundExhibits.map((exhibit) => [
        String(exhibit._id),
        exhibit,
      ])
    );

    // Keep the same order as the visitor's selection.
    const selectedExhibits = ids.map((id) => exhibitMap.get(id));

    const invalidExhibit = selectedExhibits.some((exhibit) => {
      const price = Number(exhibit.price);

      return (
        exhibit.isPaid !== true ||
        !Number.isFinite(price) ||
        price <= 0 ||
        Math.round(price * 100) !== price * 100
      );
    });

    if (invalidExhibit) {
      return res.status(400).json({
        message:
          "One or more selected exhibits are not available for paid booking or have an invalid price.",
      });
    }

    // Razorpay accepts amounts in the smallest currency unit (paise).
    const purchasedExhibits = selectedExhibits.map((exhibit) => ({
      exhibit: exhibit._id,
      title: exhibit.title,
      price: Math.round(Number(exhibit.price) * 100),
    }));

    const amount = purchasedExhibits.reduce(
      (total, exhibit) => total + exhibit.price,
      0
    );

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return res.status(400).json({
        message: "The calculated payment amount is invalid.",
      });
    }

    const receipt = `mp_${randomUUID().replace(/-/g, "")}`;

    const order = await gatewayCall(res, () =>
      req.gateway.createOrder(amount, receipt)
    );

    if (!order) return;

    if (
      !/^order_[a-zA-Z0-9]+$/.test(order.id) ||
      order.amount !== amount ||
      order.currency !== VISITOR_PASS.currency ||
      order.receipt !== receipt ||
      order.status !== "created"
    ) {
      return res.status(502).json({
        message: "Unexpected Razorpay order response.",
      });
    }

    const record = await Payment.create({
      user: req.user._id,
      product: "Museum exhibit purchase",
      exhibits: purchasedExhibits,
      amount,
      currency: VISITOR_PASS.currency,
      receipt,
      orderId: order.id,
    });

    res.status(201).json({
      payment: publicPayment(record),
      keyId: req.gatewayCredentials.keyId,
    });
  })
);

// Resume an existing pending order only after checking its gateway state.
router.post(
  "/orders/:id/resume",
  limit(15),
  requireGateway,
  asyncRoute(async (req, res) => {
    const record = await findOwned(req);

    if (!record) {
      return res.status(404).json({ message: "Payment not found" });
    }

    if (record.status !== "pending") {
      return res.status(409).json({
        message: "This order has already been paid",
      });
    }

    const order = await gatewayCall(res, () =>
      req.gateway.fetchOrder(record.orderId)
    );

    if (!order) return;

    if (order.status === "paid" || order.amount_paid > 0) {
      return res.status(409).json({
        message:
          "Payment may already be completed. Check status before retrying.",
      });
    }

    if (order.status === "attempted") {
      const payments = await gatewayCall(res, () =>
        req.gateway.fetchOrderPayments(record.orderId)
      );

      if (!payments) return;

      if (
        !Array.isArray(payments.items) ||
        payments.items.some((payment) =>
          ["authorized", "captured"].includes(payment.status)
        )
      ) {
        return res.status(409).json({
          message:
            "A payment may be processing. Check status before retrying.",
        });
      }
    }

    if (
      order.id !== record.orderId ||
      order.amount !== record.amount ||
      order.currency !== record.currency ||
      !["created", "attempted"].includes(order.status)
    ) {
      return res.status(409).json({
        message: "Order cannot be resumed. Check payment status.",
      });
    }

    res.json({
      payment: publicPayment(record),
      keyId: req.gatewayCredentials.keyId,
    });
  })
);

router.post(
  "/orders/:id/verify",
  limit(20),
  requireGateway,
  asyncRoute(async (req, res) => {
    const record = await findOwned(req);

    if (!record) {
      return res.status(404).json({ message: "Payment not found" });
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body || {};

    if (
      razorpay_order_id !== record.orderId ||
      typeof razorpay_payment_id !== "string" ||
      !/^pay_[a-zA-Z0-9]+$/.test(razorpay_payment_id) ||
      !validCheckoutSignature(
        record.orderId,
        razorpay_payment_id,
        razorpay_signature,
        req.gatewayCredentials.secret
      )
    ) {
      return res.status(400).json({
        message: "Invalid payment signature or order",
      });
    }

    if (record.status === "paid") {
      if (record.paymentId !== razorpay_payment_id) {
        return res.status(409).json({
          message: "Order already paid",
        });
      }

      return res.json(publicPayment(record));
    }

    const result = await gatewayCall(res, () =>
      Promise.all([
        req.gateway.fetchOrder(record.orderId),
        req.gateway.fetchPayment(razorpay_payment_id),
      ])
    );

    if (!result) return;

    const [order, payment] = result;

    if (
      payment.id !== razorpay_payment_id ||
      payment.order_id !== record.orderId ||
      payment.amount !== record.amount ||
      payment.currency !== record.currency
    ) {
      return res.status(400).json({
        message: "Payment details do not match this order",
      });
    }

    if (!isCapturedPayment(order, payment, record)) {
      return res.status(202).json(publicPayment(record));
    }

    const updated = await markPaid(record, payment.id);

    if (!updated) {
      return res.status(409).json({
        message: "Payment conflict. Contact support.",
      });
    }

    res.json(publicPayment(updated));
  })
);

// Server-to-server reconciliation recovers payments if the browser callback was lost.
router.post(
  "/orders/:id/status",
  limit(20),
  requireGateway,
  asyncRoute(async (req, res) => {
    const record = await findOwned(req);

    if (!record) {
      return res.status(404).json({ message: "Payment not found" });
    }

    if (record.status === "paid") {
      return res.json(publicPayment(record));
    }

    const result = await gatewayCall(res, () =>
      Promise.all([
        req.gateway.fetchOrder(record.orderId),
        req.gateway.fetchOrderPayments(record.orderId),
      ])
    );

    if (!result) return;

    const [order, payments] = result;
// Mark an order failed only when Razorpay confirms it has expired.
// An individual failed card attempt does not necessarily mean
// the entire order has failed; the visitor may retry.
if (order.status === "expired") {
  const failedRecord = await Payment.findOneAndUpdate(
    {
      _id: record._id,
      user: record.user,
      status: "pending",
    },
    {
      $set: {
        status: "failed",
      },
    },
    { new: true }
  );

  return res.json(
    publicPayment(failedRecord || record)
  );
}
    const payment = payments.items?.find((item) =>
      isCapturedPayment(order, item, record)
    );

    if (!payment) {
      return res.status(202).json(publicPayment(record));
    }

    const updated = await markPaid(record, payment.id);

    if (!updated) {
      return res.status(409).json({
        message: "Payment conflict. Contact support.",
      });
    }

    res.json(publicPayment(updated));
  })
);

export default router;
