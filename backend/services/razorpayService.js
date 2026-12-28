import { createHmac, timingSafeEqual } from "node:crypto";

// All prices are in paise. Never accept a client-supplied price.
export const VISITOR_PASS = Object.freeze({
  name: "Demo museum visitor pass",
  unitAmount: 10000,
  currency: "INR",
  maxQuantity: 10,
});

export function getTestCredentials(env = process.env) {
  const keyId = env.RAZORPAY_KEY_ID?.trim();
  const secret = env.RAZORPAY_KEY_SECRET?.trim();
  return keyId?.startsWith("rzp_test_") && secret ? { keyId, secret } : null;
}

export function quantityToAmount(quantity) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > VISITOR_PASS.maxQuantity) {
    throw new RangeError("Choose between 1 and 10 passes");
  }
  return quantity * VISITOR_PASS.unitAmount;
}

export function validCheckoutSignature(orderId, paymentId, signature, secret) {
  if (typeof signature !== "string" || !/^[a-f\d]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

export function isCapturedPayment(order, payment, record) {
  return (
    order?.id === record.orderId &&
    order?.status === "paid" &&
    order?.amount === record.amount &&
    order?.amount_paid === record.amount &&
    order?.currency === record.currency &&
    typeof payment?.id === "string" &&
    /^pay_[a-zA-Z0-9]+$/.test(payment.id) &&
    payment.order_id === record.orderId &&
    payment.status === "captured" &&
    payment.amount === record.amount &&
    payment.currency === record.currency
  );
}

export function razorpayClient(credentials, fetchImpl = fetch) {
  async function request(path, body) {
    const response = await fetchImpl(`https://api.razorpay.com/v1/${path}`, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: `Basic ${Buffer.from(`${credentials.keyId}:${credentials.secret}`).toString("base64")}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error("Razorpay request unsuccessful");
    const data = await response.json();
    if (!data || typeof data !== "object") throw new Error("Invalid Razorpay response");
    return data;
  }
  return {
    createOrder: (amount, receipt) => request("orders", { amount, currency: VISITOR_PASS.currency, receipt, partial_payment: false }),
    fetchOrder: (id) => request(`orders/${encodeURIComponent(id)}`),
    fetchPayment: (id) => request(`payments/${encodeURIComponent(id)}`),
    fetchOrderPayments: (id) => request(`orders/${encodeURIComponent(id)}/payments`),
  };
}
