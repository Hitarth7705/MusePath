
import { Payment } from "../models/Payment.js";

export const getAdminPayments = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
    );

    const requestedStatus = String(req.query.status || "all").toLowerCase();

    const allowedStatuses = ["all", "paid", "pending", "failed"];

    if (!allowedStatuses.includes(requestedStatus)) {
      return res.status(400).json({
        message: "Invalid payment status filter.",
      });
    }

    const filter =
      requestedStatus === "all"
        ? {}
        : { status: requestedStatus };

    const [payments, totalRecords, summary] = await Promise.all([
      Payment.find(filter)
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Payment.countDocuments(filter),

      Payment.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            amount: { $sum: "$amount" },
          },
        },
      ]),
    ]);

    const totals = {
      totalPayments: 0,
      successfulPayments: 0,
      pendingPayments: 0,
      failedPayments: 0,
      totalRevenue: 0,
    };

    for (const item of summary) {
      totals.totalPayments += item.count;

      if (item._id === "paid") {
        totals.successfulPayments = item.count;
        totals.totalRevenue = item.amount;
      } else if (item._id === "pending") {
        totals.pendingPayments = item.count;
      } else if (item._id === "failed") {
        totals.failedPayments = item.count;
      }
    }

    const formattedPayments = payments.map((payment) => ({
      id: String(payment._id),
      visitor: {
        id: payment.user?._id
          ? String(payment.user._id)
          : null,
        name: payment.user?.name || "Unknown visitor",
        email: payment.user?.email || "Email unavailable",
      },
      product: payment.product,
      exhibits: (payment.exhibits || []).map((item) => ({
        exhibitId: String(item.exhibit),
        title: item.title,
        price: item.price / 100,
      })),
      amount: payment.amount / 100,
      currency: payment.currency,
      status: payment.status === "paid"
        ? "success"
        : payment.status,
      orderId: payment.orderId,
      paymentId: payment.paymentId || null,
      mode: payment.mode,
      createdAt: payment.createdAt,
      paidAt: payment.paidAt || null,
    }));

    return res.json({
      payments: formattedPayments,
      summary: {
        ...totals,
        totalRevenue: totals.totalRevenue / 100,
      },
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalRecords / limit),
        totalRecords,
        limit,
      },
    });
  } catch (error) {
    console.error("Admin payments error:", error);

    return res.status(500).json({
      message: "Unable to fetch payment records.",
    });
  }
};
