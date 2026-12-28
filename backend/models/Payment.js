import mongoose from "mongoose";

const { Schema, model } = mongoose;

const paymentSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  product: { type: String, required: true, immutable: true },
  quantity: { type: Number, required: true, min: 1, max: 10, immutable: true },
  amount: { type: Number, required: true, min: 1, immutable: true },
  currency: { type: String, required: true, enum: ["INR"], immutable: true },
  mode: { type: String, required: true, enum: ["test"], default: "test", immutable: true },
  receipt: { type: String, required: true, unique: true, immutable: true },
  orderId: { type: String, required: true, unique: true, immutable: true },
  paymentId: { type: String, unique: true, sparse: true },
  status: { type: String, enum: ["pending", "paid"], default: "pending", required: true },
  paidAt: Date,
}, { timestamps: true });

paymentSchema.index({ user: 1, createdAt: -1 });

export const Payment = model("Payment", paymentSchema);
