
import mongoose from "mongoose";

const { Schema, model } = mongoose;

const purchasedExhibitSchema = new Schema(
  {
    exhibit: {
      type: Schema.Types.ObjectId,
      ref: "Exhibit",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const paymentSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    product: {
      type: String,
      default: "Museum exhibit purchase",
      immutable: true,
    },

    // Kept optional for compatibility with older visitor-pass records.
    quantity: {
      type: Number,
      min: 1,
      max: 10,
      immutable: true,
    },

    exhibits: {
      type: [purchasedExhibitSchema],
      default: [],
      immutable: true,
    },

    // Razorpay amount in paise.
    amount: {
      type: Number,
      required: true,
      min: 1,
      immutable: true,
    },

    currency: {
      type: String,
      required: true,
      enum: ["INR"],
      immutable: true,
    },

    mode: {
      type: String,
      required: true,
      enum: ["test"],
      default: "test",
      immutable: true,
    },

    receipt: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
    },

    orderId: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
    },

    paymentId: {
      type: String,
      unique: true,
      sparse: true,
    },

    status: {
      type: String,
enum: ["pending", "paid", "failed"],
      default: "pending",
      required: true,
    },

    paidAt: Date,
  },
  { timestamps: true }
);

paymentSchema.index({ user: 1, createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: -1 });

export const Payment = model("Payment", paymentSchema);
