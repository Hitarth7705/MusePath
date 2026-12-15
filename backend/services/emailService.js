import { google } from "googleapis";

import {
  getEmailConfigModel,
} from "../models/EmailConfig.js";

import {
  decrypt,
} from "../utils/encryption.js";

// ========================================
// Load Gmail Configuration
// ========================================

async function getGmailClient() {
  const EmailConfig =
    await getEmailConfigModel();

  const config = await EmailConfig.findOne({
    provider: "gmail",
    isActive: true,
  }).lean();

  if (!config) {
    throw new Error(
      "Active Gmail configuration not found"
    );
  }

  const oauth2Client = new google.auth.OAuth2(
    decrypt(config.clientId),
    decrypt(config.clientSecret),
    "https://developers.google.com/oauthplayground"
  );

  oauth2Client.setCredentials({
    refresh_token: decrypt(
      config.refreshToken
    ),
  });
// ========================================
// Verify OAuth Authentication
// ========================================

try {
  const { token } =
    await oauth2Client.getAccessToken();

  if (!token) {
    throw new Error("Access token is missing");
  }

  console.log(
    "Google OAuth access token generated successfully"
  );
} catch (error) {
  console.error(
    "OAuth authentication failed:",
    error.message
  );

  console.error(
    "Google OAuth error:",
    error.response?.data?.error
  );

  console.error(
    "Error description:",
    error.response?.data?.error_description
  );

  throw new Error(
    "Google OAuth authentication failed"
  );
}
  const gmail = google.gmail({
    version: "v1",
    auth: oauth2Client,
  });

  return {
    gmail,
    email: config.email,
    senderName:
      config.senderName || "MusePath",
  };
}

// ========================================
// Validate Email Address
// ========================================

function validateEmail(email) {
  if (
    typeof email !== "string" ||
    email.length > 254 ||
    /[\r\n]/.test(email) ||
    !/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(email)
  ) {
    throw new Error("Invalid email address");
  }

  return email;
}

// ========================================
// Encode Email Header
// ========================================

function encodeHeader(value) {
  const safeValue = String(value)
    .replace(/[\r\n]/g, " ")
    .trim();

  return `=?UTF-8?B?${Buffer.from(
    safeValue,
    "utf8"
  ).toString("base64")}?=`;
}

// ========================================
// Send Email Using Gmail API
// ========================================

export async function sendEmail({
  to,
  subject,
  html,
  replyTo,
}) {
  const recipient = validateEmail(to);

  if (
    typeof subject !== "string" ||
    !subject.trim() ||
    subject.length > 200
  ) {
    throw new Error("Invalid email subject");
  }

  if (
    typeof html !== "string" ||
    !html.trim()
  ) {
    throw new Error("Email content is required");
  }

  const {
    gmail,
    email,
    senderName,
  } = await getGmailClient();

  const headers = [
    `From: ${encodeHeader(senderName)} <${validateEmail(email)}>`,
    `To: ${recipient}`,
    `Subject: ${encodeHeader(subject)}`,
    "MIME-Version: 1.0",
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
  ];

  if (replyTo) {
    headers.push(
      `Reply-To: ${validateEmail(replyTo)}`
    );
  }

  const encodedBody = Buffer.from(
    html,
    "utf8"
  )
    .toString("base64")
    .match(/.{1,76}/g)
    .join("\r\n");

  const message = [
    ...headers,
    "",
    encodedBody,
  ].join("\r\n");

  const encodedMessage = Buffer.from(
    message,
    "utf8"
  ).toString("base64url");

  try {
    const response =
      await gmail.users.messages.send({
        userId: "me",

        requestBody: {
          raw: encodedMessage,
        },
      });

    console.log(
      "Gmail API accepted email:",
      response.data.id
    );

    return {
      success: true,
      messageId: response.data.id,
      threadId: response.data.threadId,
    };
  } catch (error) {
  console.error("\n================================");
  console.error("Gmail API request failed");
  console.error("Status:", error.response?.status);
  console.error("Error code:", error.code);
  console.error("Message:", error.message);

  console.error(
    "Google error details:",
    JSON.stringify(
      error.response?.data?.error || {},
      null,
      2
    )
  );

  console.error("================================\n");

  throw new Error(
    "Unable to send email through Gmail API"
  );
}
}