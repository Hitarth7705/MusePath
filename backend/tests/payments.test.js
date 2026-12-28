import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  getTestCredentials, quantityToAmount, validCheckoutSignature, isCapturedPayment, razorpayClient,
} from "../services/razorpayService.js";

test("only test-mode credentials are accepted", () => {
  assert.equal(getTestCredentials({}), null);
  assert.equal(getTestCredentials({ RAZORPAY_KEY_ID: "rzp_live_example", RAZORPAY_KEY_SECRET: "example" }), null);
  assert.equal(getTestCredentials({ RAZORPAY_KEY_ID: "rzp_test_example" }), null);
  assert.deepEqual(getTestCredentials({ RAZORPAY_KEY_ID: "rzp_test_example", RAZORPAY_KEY_SECRET: "example" }),
    { keyId: "rzp_test_example", secret: "example" });
});

test("quantity is priced server-side in paise", () => {
  assert.equal(quantityToAmount(1), 10000);
  assert.equal(quantityToAmount(10), 100000);
  for (const quantity of [0, 11, 1.5, "2", null, NaN, Infinity]) {
    assert.throws(() => quantityToAmount(quantity), RangeError);
  }
});

test("signature must match the stored order and payment", () => {
  const signature = createHmac("sha256", "test-secret").update("order_A|pay_B").digest("hex");
  assert.equal(validCheckoutSignature("order_A", "pay_B", signature, "test-secret"), true);
  assert.equal(validCheckoutSignature("order_C", "pay_B", signature, "test-secret"), false);
  assert.equal(validCheckoutSignature("order_A", "pay_C", signature, "test-secret"), false);
  assert.equal(validCheckoutSignature("order_A", "pay_B", "invalid", "test-secret"), false);
});

test("only a captured, full, matching INR payment can settle a paid order", () => {
  const record = { orderId: "order_A", amount: 10000, currency: "INR" };
  const order = { id: "order_A", status: "paid", amount: 10000, amount_paid: 10000, currency: "INR" };
  const payment = { id: "pay_B", order_id: "order_A", status: "captured", amount: 10000, currency: "INR" };
  assert.equal(isCapturedPayment(order, payment, record), true);
  for (const bad of [
    { status: "authorized" }, { status: "failed" }, { amount: 1 },
    { currency: "USD" }, { order_id: "order_C" }, { id: "fake" },
  ]) assert.equal(isCapturedPayment(order, { ...payment, ...bad }, record), false);
  assert.equal(isCapturedPayment({ ...order, status: "attempted" }, payment, record), false);
  assert.equal(isCapturedPayment({ ...order, amount_paid: 1 }, payment, record), false);
});

test("Razorpay order request uses server amount, test credentials and disables partial payment", async () => {
  const client = razorpayClient({ keyId: "rzp_test_example", secret: "example" }, async (url, options) => {
    assert.equal(url, "https://api.razorpay.com/v1/orders");
    assert.equal(options.method, "POST");
    assert.equal(options.headers.Authorization, `Basic ${Buffer.from("rzp_test_example:example").toString("base64")}`);
    assert.deepEqual(JSON.parse(options.body), {
      amount: 20000, currency: "INR", receipt: "mp_test", partial_payment: false,
    });
    return new Response(JSON.stringify({ id: "order_A" }), { status: 200 });
  });
  assert.deepEqual(await client.createOrder(20000, "mp_test"), { id: "order_A" });
});

test("the gateway does not silently treat HTTP errors as success", async () => {
  const client = razorpayClient({ keyId: "rzp_test_example", secret: "example" },
    async () => new Response("{}", { status: 401 }));
  await assert.rejects(() => client.fetchOrder("order_A"), /unsuccessful/);
});
