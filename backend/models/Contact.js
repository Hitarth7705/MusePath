import mongoose from "mongoose";

const { Schema, model } = mongoose;

const contactSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },

    subject: {
      type: String,
      required: true,
      enum: [
        "General enquiry",
        "Visitor support",
        "Technical issue",
        "Feedback",
        "Collaboration",
        "Other",
      ],
    },

    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },

    status: {
      type: String,
      enum: ["new", "read", "replied", "resolved"],
      default: "new",
    },
  },
  {
    timestamps: true,
  }
);

contactSchema.index({
  status: 1,
  createdAt: -1,
});

contactSchema.index({
  createdAt: -1,
});

export const Contact = model(
  "Contact",
  contactSchema
);