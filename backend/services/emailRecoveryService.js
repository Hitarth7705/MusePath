import { Contact } from "../models/index.js";

// ========================================
// Recovery Configuration
// ========================================

const STALE_EMAIL_MS = 10 * 60 * 1000;

// ========================================
// Identify Interrupted Email Operations
// ========================================

export async function recoverInterruptedEmails() {
  const cutoff = new Date(
    Date.now() - STALE_EMAIL_MS
  );

  const recoveryMessage =
    "Email outcome is uncertain. Check Gmail Sent before attempting recovery.";

  // ======================================
  // Admin Notifications
  // ======================================

  const adminResult = await Contact.updateMany(
    {
      "adminNotification.status": "sending",

      "adminNotification.lastAttemptAt": {
        $lte: cutoff,
      },

      "adminNotification.error": null,
    },
    {
      $set: {
        "adminNotification.error":
          recoveryMessage,
      },
    }
  );

  // ======================================
  // Visitor Confirmations
  // ======================================

  const visitorResult = await Contact.updateMany(
    {
      "visitorConfirmation.status": "sending",

      "visitorConfirmation.lastAttemptAt": {
        $lte: cutoff,
      },

      "visitorConfirmation.error": null,
    },
    {
      $set: {
        "visitorConfirmation.error":
          recoveryMessage,
      },
    }
  );

  // ======================================
  // Administrator Replies
  // ======================================

  const replyResult = await Contact.updateMany(
    {
      replies: {
        $elemMatch: {
          "emailStatus.status": "sending",

          "emailStatus.lastAttemptAt": {
            $lte: cutoff,
          },

          "emailStatus.error": null,
        },
      },
    },
    {
      $set: {
        "replies.$[reply].emailStatus.error":
          recoveryMessage,
      },
    },
    {
      arrayFilters: [
        {
          "reply.emailStatus.status": "sending",

          "reply.emailStatus.lastAttemptAt": {
            $lte: cutoff,
          },

          "reply.emailStatus.error": null,
        },
      ],
    }
  );

  const affectedDocuments =
    adminResult.modifiedCount +
    visitorResult.modifiedCount +
    replyResult.modifiedCount;

  if (affectedDocuments > 0) {
    console.warn(
      "Interrupted email operations detected:",
      affectedDocuments
    );
  }

  return {
    adminNotifications:
      adminResult.modifiedCount,

    visitorConfirmations:
      visitorResult.modifiedCount,

    replyDocuments:
      replyResult.modifiedCount,
  };
}