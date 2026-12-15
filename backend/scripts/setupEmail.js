import "dotenv/config";

import {
  getEmailConfigModel,
} from "../models/EmailConfig.js";

import {
  encrypt,
} from "../utils/encryption.js";

import {
  disconnectEmailDatabase,
} from "../config/emailDatabase.js";

// ========================================
// Validate Environment Variables
// ========================================

const requiredVariables = [
  "EMAIL_MONGO_URI",
  "EMAIL_ENCRYPTION_KEY",
  "GMAIL_CLIENT_ID",
  "GMAIL_CLIENT_SECRET",
  "GMAIL_REFRESH_TOKEN",
  "GMAIL_USER",
];

async function setupEmail() {
  try {
    const missingVariables =
      requiredVariables.filter(
        (name) => !process.env[name]?.trim()
      );

    if (missingVariables.length > 0) {
      throw new Error(
        `Missing environment variables: ${missingVariables.join(", ")}`
      );
    }

    console.log(
      "Initializing MusePath email configuration..."
    );

    const EmailConfig =
      await getEmailConfigModel();

    await EmailConfig.init();

    // ========================================
    // Encrypt OAuth Credentials
    // ========================================

    const configuration = {
      provider: "gmail",

      email: process.env.GMAIL_USER.trim(),

      clientId: encrypt(
        process.env.GMAIL_CLIENT_ID.trim()
      ),

      clientSecret: encrypt(
        process.env.GMAIL_CLIENT_SECRET.trim()
      ),

      refreshToken: encrypt(
        process.env.GMAIL_REFRESH_TOKEN.trim()
      ),

      senderName:
        process.env.EMAIL_FROM_NAME || "MusePath",

      isActive: true,
    };

    // ========================================
    // Save Configuration
    // ========================================

    await EmailConfig.findOneAndUpdate(
      {
        provider: "gmail",
      },
      {
        $set: configuration,
      },
      {
        upsert: true,
        runValidators: true,
      }
    );

    console.log("\n================================");
    console.log("Email configuration saved successfully");
    console.log("Provider: Gmail API");
    console.log(
      `Sender: ${configuration.email}`
    );
    console.log("Encryption: AES-256-GCM");
    console.log("Database: MusePath email database");
    console.log("================================\n");
  } catch (error) {
  console.error("\n================================");
  console.error("Email configuration failed");
  console.error("Error type:", error.name);
  console.error("Error message:", error.message);
  console.error("Error code:", error.code || "N/A");
  console.error("================================\n");

  process.exitCode = 1;
} finally {
    await disconnectEmailDatabase();
  }
}

await setupEmail();