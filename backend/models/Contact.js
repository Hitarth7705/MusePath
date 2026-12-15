import mongoose from "mongoose";

const { Schema, model } = mongoose;

// ========================================
// Email Delivery Status Schema
// ========================================

const emailStatusSchema = new Schema(
  {
    status: {
      type: String,
      enum: [
        "pending",
        "sending",
        "sent",
        "failed",
      ],
      default: "pending",
    },

    messageId: {
      type: String,
      default: null,
    },

    threadId: {
      type: String,
      default: null,
    },

    sentAt: {
      type: Date,
      default: null,
    },

    lastAttemptAt: {
      type: Date,
      default: null,
    },

    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },

    error: {
      type: String,
      default: null,
      maxlength: 500,
    },
  },
  {
    _id: false,
  }
);

// ========================================
// Admin Reply History Schema
// ========================================

const replySchema = new Schema(
  {
    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 5000,
    },

    repliedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    adminName: {
      type: String,
      default: "MusePath Administrator",
      trim: true,
      maxlength: 100,
    },

    emailStatus: {
      type: emailStatusSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
  }
);

// ========================================
// Contact Schema
// ========================================

const contactSchema = new Schema(
  {
    // ====================================
    // Visitor Information
    // ====================================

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

    // ====================================
    // Enquiry Status
    // ====================================

    status: {
      type: String,
      enum: [
        "new",
        "read",
        "replied",
        "resolved",
      ],
      default: "new",
    },

    // ====================================
    // Email Notification Tracking
    // ====================================

    adminNotification: {
      type: emailStatusSchema,
      default: undefined,
    },

    visitorConfirmation: {
      type: emailStatusSchema,
      default: undefined,
    },

    // ====================================
    // Admin Reply History
    // ====================================

    replies: {
      type: [replySchema],
      default: [],
    },

    lastRepliedAt: {
      type: Date,
      default: null,
    },

    lastRepliedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ========================================
// Existing Database Indexes
// ========================================

contactSchema.index({
  status: 1,
  createdAt: -1,
});

contactSchema.index({
  createdAt: -1,
});

// ========================================
// Email Tracking Indexes
// ========================================

contactSchema.index({
  "adminNotification.status": 1,
  createdAt: -1,
});

contactSchema.index({
  "visitorConfirmation.status": 1,
  createdAt: -1,
});
// ========================================
// Email Submission Rate Limit Index
// ========================================

contactSchema.index({
  email: 1,
  createdAt: -1,
});
// ========================================
// Export Contact Model
// ========================================

export const Contact = model(
  "Contact",
  contactSchema
);