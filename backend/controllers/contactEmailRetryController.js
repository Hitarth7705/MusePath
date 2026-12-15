import mongoose from "mongoose";

import { Contact } from "../models/index.js";

import {
  sendAdminNotification,
  sendVisitorConfirmation,
} from "../services/contactEmailService.js";

import {
  sendContactReply,
} from "../services/contactReplyService.js";

// ========================================
// Retry Configuration
// ========================================

const MAX_ATTEMPTS = 5;

const RETRY_DELAY = 60 * 1000;

// ========================================
// Validate Retry Eligibility
// ========================================

function validateRetry(emailStatus) {
  if (!emailStatus) {
    return "Email tracking is unavailable.";
  }

  if (emailStatus.status === "sent") {
    return "This email has already been sent.";
  }

  if (emailStatus.status === "sending") {
    return "Email sending is in progress or its outcome is uncertain.";
  }

  if (
    !["failed", "pending"].includes(
      emailStatus.status
    )
  ) {
    return "This email cannot be retried.";
  }

  if (
    emailStatus.attempts >= MAX_ATTEMPTS
  ) {
    return "Maximum retry attempts reached.";
  }

  if (emailStatus.lastAttemptAt) {
    const elapsed =
      Date.now() -
      new Date(
        emailStatus.lastAttemptAt
      ).getTime();

    if (elapsed < RETRY_DELAY) {
      return "Please wait 60 seconds between email attempts.";
    }
  }

  return null;
}

// ========================================
// Retry Contact Notification
// ========================================

export async function retryContactEmail(
  req,
  res,
  next
) {
  try {
    const { id } = req.params;

    const { type, confirmed } =
      req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid contact ID.",
      });
    }

    if (
      ![
        "adminNotification",
        "visitorConfirmation",
      ].includes(type)
    ) {
      return res.status(400).json({
        message: "Invalid email type.",
      });
    }

    if (confirmed !== true) {
      return res.status(400).json({
        message: "Retry confirmation is required.",
      });
    }

    const contact =
      await Contact.findById(id);

    if (!contact) {
      return res.status(404).json({
        message: "Contact message not found.",
      });
    }

    const validationError =
      validateRetry(contact[type]);

    if (validationError) {
      return res.status(409).json({
        message: validationError,
      });
    }

    let result;

    if (type === "adminNotification") {
      result =
        await sendAdminNotification(contact);
    } else {
      result =
        await sendVisitorConfirmation(contact);
    }

    const updatedContact =
      await Contact.findById(id);

    return res.status(
      result.success ? 200 : 202
    ).json({
      success: result.success,

      emailSent: result.success,

      message: result.success
        ? "Email sent successfully."
        : "Email sending was not completed. Refresh its status.",

      contact: updatedContact,
    });
  } catch (error) {
    next(error);
  }
}

// ========================================
// Retry Admin Reply Email
// ========================================

export async function retryReplyEmail(
  req,
  res,
  next
) {
  try {
    const { id, replyId } = req.params;

    if (
      !mongoose.isValidObjectId(id) ||
      !mongoose.isValidObjectId(replyId)
    ) {
      return res.status(400).json({
        message: "Invalid contact or reply ID.",
      });
    }

    if (req.body?.confirmed !== true) {
      return res.status(400).json({
        message: "Retry confirmation is required.",
      });
    }

    const contact =
      await Contact.findById(id);

    if (!contact) {
      return res.status(404).json({
        message: "Contact message not found.",
      });
    }

    const reply =
      contact.replies.id(replyId);

    if (!reply) {
      return res.status(404).json({
        message: "Reply not found.",
      });
    }

    const validationError =
      validateRetry(reply.emailStatus);

    if (validationError) {
      return res.status(409).json({
        message: validationError,
      });
    }

    const result =
      await sendContactReply(id, replyId);

    const updatedContact =
      await Contact.findById(id);

    return res.status(
      result.success ? 200 : 202
    ).json({
      success: result.success,

      emailSent: result.success,

      message: result.success
        ? "Reply email sent successfully."
        : "Reply sending was not completed. Refresh its status.",

      contact: updatedContact,
    });
  } catch (error) {
    next(error);
  }
}