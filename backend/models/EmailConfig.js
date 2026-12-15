import mongoose from "mongoose";
import {
  connectEmailDatabase,
} from "../config/emailDatabase.js";

// ========================================
// Encrypted Credential Schema
// ========================================

const encryptedSchema = new mongoose.Schema(
  {
    iv: {
      type: String,
      required: true,
    },

    authTag: {
      type: String,
      required: true,
    },

    encryptedData: {
      type: String,
      required: true,
    },
  },
  {
    _id: false,
  }
);

// ========================================
// Email Configuration Schema
// ========================================

const emailConfigSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      default: "gmail",
      unique: true,
      required: true,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    clientId: {
      type: encryptedSchema,
      required: true,
    },

    clientSecret: {
      type: encryptedSchema,
      required: true,
    },

    refreshToken: {
      type: encryptedSchema,
      required: true,
    },

    senderName: {
      type: String,
      default: "MusePath",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "emailconfigs",
  }
);

// ========================================
// Get Model From Separate Database
// ========================================

export async function getEmailConfigModel() {
  const connection = await connectEmailDatabase();

  return (
    connection.models.EmailConfig ||
    connection.model(
      "EmailConfig",
      emailConfigSchema
    )
  );
}