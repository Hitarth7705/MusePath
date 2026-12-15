import { Contact } from "../models/index.js";

import { sendEmail } from "./emailService.js";

import {
  adminReplyTemplate,
  getReferenceId,
} from "../templates/emailTemplates.js";

// ========================================
// Send and Track Admin Reply
// ========================================

export async function sendContactReply(
  contactId,
  replyId
) {
  // Claim the reply atomically to prevent
  // simultaneous duplicate sending attempts.

  const contact = await Contact.findOneAndUpdate(
    {
      _id: contactId,

      replies: {
  $elemMatch: {
    _id: replyId,

    "emailStatus.status": {
      $in: ["pending", "failed"],
    },

    "emailStatus.attempts": {
      $lt: 5,
    },

    $or: [
      {
        "emailStatus.lastAttemptAt": null,
      },
      {
        "emailStatus.lastAttemptAt": {
          $lte: new Date(
            Date.now() - 60 * 1000
          ),
        },
      },
    ],
  },
},
    },
    {
      $set: {
        "replies.$.emailStatus.status": "sending",

        "replies.$.emailStatus.lastAttemptAt":
          new Date(),

        "replies.$.emailStatus.error": null,
      },

      $inc: {
        "replies.$.emailStatus.attempts": 1,
      },
    },
    {
      new: true,
    }
  );

  if (!contact) {
    return {
      success: false,
      skipped: true,
    };
  }

  const reply = contact.replies.id(replyId);

  let result;

  // ========================================
  // Send Email Through Gmail API
  // ========================================

  try {
    result = await sendEmail({
      to: contact.email,

      subject:
        `MusePath | Response to Enquiry | ${getReferenceId(contact)}`,

      html: adminReplyTemplate(
        contact,
        reply.message
      ),

      replyTo:
        process.env.ADMIN_EMAIL || undefined,
    });
  } catch (error) {
    // ======================================
    // Record Failed Email
    // ======================================

    await Contact.updateOne(
      {
        _id: contactId,
        "replies._id": replyId,
      },
      {
        $set: {
          "replies.$.emailStatus.status":
            "failed",

          "replies.$.emailStatus.error":
            "Email sending failed. Please review the server logs.",
        },
      }
    );

    console.error(
      "Admin reply email failed:",
      String(replyId),
      error.name
    );

    return {
      success: false,
    };
  }

  // ========================================
  // Record Successful Email
  // ========================================

  const sentAt = new Date();

  await Contact.updateOne(
    {
      _id: contactId,
      "replies._id": replyId,
    },
    {
      $set: {
        "replies.$.emailStatus.status": "sent",

        "replies.$.emailStatus.messageId":
          result.messageId,

        "replies.$.emailStatus.threadId":
          result.threadId,

        "replies.$.emailStatus.sentAt": sentAt,

        "replies.$.emailStatus.error": null,
      },
    }
  );

  // Update enquiry status without reopening
  // an enquiry that is already resolved.

  await Contact.updateOne(
    {
      _id: contactId,

      status: {
        $ne: "resolved",
      },
    },
    {
      $set: {
        status: "replied",
      },
    }
  );

  await Contact.updateOne(
    {
      _id: contactId,

      $or: [
        { lastRepliedAt: null },

        {
          lastRepliedAt: {
            $lte: sentAt,
          },
        },
      ],
    },
    {
      $set: {
        lastRepliedAt: sentAt,

        lastRepliedBy: reply.repliedBy,
      },
    }
  );

  console.log(
    "Admin reply email sent:",
    String(replyId)
  );

  return {
    success: true,
    messageId: result.messageId,
  };
}