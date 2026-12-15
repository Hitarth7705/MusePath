import { Contact } from "../models/index.js";

import { sendEmail } from "./emailService.js";

import {
  getReferenceId,
  adminNotificationTemplate,
  visitorConfirmationTemplate,
} from "../templates/emailTemplates.js";

// ========================================
// Send and Track Individual Email
// ========================================

async function sendTrackedEmail(
  contact,
  field,
  emailOptions
) {
  // Atomically claim the email before sending.
  // Prevents simultaneous duplicate attempts.

  const claimed = await Contact.findOneAndUpdate(
    {
  _id: contact._id,

  [`${field}.status`]: {
    $in: ["pending", "failed"],
  },

  [`${field}.attempts`]: {
    $lt: 5,
  },

  $or: [
    {
      [`${field}.lastAttemptAt`]: null,
    },
    {
      [`${field}.lastAttemptAt`]: {
        $lte: new Date(
          Date.now() - 60 * 1000
        ),
      },
    },
  ],
},
    {
      new: true,
    }
  );

  if (!claimed) {
    return {
      success: false,
      skipped: true,
    };
  }

  let result;

  try {
    result = await sendEmail(emailOptions);
  } catch (error) {
    await Contact.updateOne(
      {
        _id: contact._id,
      },
      {
        $set: {
          [`${field}.status`]: "failed",

          [`${field}.error`]:
            "Email sending failed. Please review the server logs.",
        },
      }
    );

    console.error(
      `Contact email failed: ${field}`,
      String(contact._id),
      error.name
    );

    return {
      success: false,
    };
  }

  // Gmail accepted the email.
  // Record the result separately from sending.

  await Contact.updateOne(
    {
      _id: contact._id,
    },
    {
      $set: {
        [`${field}.status`]: "sent",
        [`${field}.messageId`]: result.messageId,
        [`${field}.threadId`]: result.threadId,
        [`${field}.sentAt`]: new Date(),
        [`${field}.error`]: null,
      },
    }
  );

  console.log(
    `Contact email sent: ${field}`,
    String(contact._id)
  );

  return {
    success: true,
    messageId: result.messageId,
  };
}

// ========================================
// Admin Notification
// ========================================

export async function sendAdminNotification(contact) {
  return sendTrackedEmail(
    contact,
    "adminNotification",
    {
      to: process.env.ADMIN_EMAIL,

      subject:
        `MusePath | New Enquiry | ${getReferenceId(contact)}`,

      html: adminNotificationTemplate(contact),

      replyTo: contact.email,
    }
  );
}

// ========================================
// Visitor Confirmation
// ========================================

export async function sendVisitorConfirmation(contact) {
  return sendTrackedEmail(
    contact,
    "visitorConfirmation",
    {
      to: contact.email,

      subject:
        `MusePath | Enquiry Received | ${getReferenceId(contact)}`,

      html: visitorConfirmationTemplate(contact),

      replyTo: process.env.ADMIN_EMAIL || undefined,
    }
  );
}

// ========================================
// Process Both Contact Emails
// ========================================

export async function sendContactEmails(contact) {
  const results = await Promise.allSettled([
    sendAdminNotification(contact),
    sendVisitorConfirmation(contact),
  ]);

  results.forEach((result, index) => {
    if (result.status === "rejected") {
      console.error(
        "Contact email processing failed:",
        index === 0
          ? "adminNotification"
          : "visitorConfirmation",
        String(contact._id)
      );
    }
  });

  return results;
}