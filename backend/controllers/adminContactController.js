import mongoose from "mongoose";

import { Contact } from "../models/index.js";

import {
  sendContactReply,
} from "../services/contactReplyService.js";

const statuses = [
  "new",
  "read",
  "replied",
  "resolved",
];

// ========================================
// Get All Contact Messages
// ========================================

export async function getContacts(
  req,
  res,
  next
) {
  try {
    const contacts = await Contact.find()
      .sort({ createdAt: -1 })
      .lean();

    res.json(contacts);
  } catch (error) {
    next(error);
  }
}

// ========================================
// Get Single Contact Message
// ========================================

export async function getContact(
  req,
  res,
  next
) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid contact ID.",
      });
    }

    const contact = await Contact.findById(id);

    if (!contact) {
      return res.status(404).json({
        message: "Contact message not found.",
      });
    }

    res.json(contact);
  } catch (error) {
    next(error);
  }
}

// ========================================
// Update Contact Status
// ========================================

export async function updateContactStatus(
  req,
  res,
  next
) {
  try {
    const { id } = req.params;

    const { status } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid contact ID.",
      });
    }

    if (!statuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid contact status.",
      });
    }

    const contact = await Contact.findByIdAndUpdate(
      id,
      {
        $set: { status },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!contact) {
      return res.status(404).json({
        message: "Contact message not found.",
      });
    }

    res.json({
      success: true,

      message:
        "Contact status updated successfully.",

      contact,
    });
  } catch (error) {
    next(error);
  }
}

// ========================================
// Send Admin Email Reply
// ========================================

export async function replyToContact(
  req,
  res,
  next
) {
  try {
    const { id } = req.params;

    const { message } = req.body || {};

    // ======================================
    // Validate Contact ID
    // ======================================

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid contact ID.",
      });
    }

    // ======================================
    // Validate Reply Message
    // ======================================

    if (
      typeof message !== "string" ||
      message.trim().length < 2 ||
      message.trim().length > 5000
    ) {
      return res.status(400).json({
        message:
          "Reply must contain 2–5000 characters.",
      });
    }

    // ======================================
    // Create Reply Record
    // ======================================

    const replyId =
      new mongoose.Types.ObjectId();

    const reply = {
      _id: replyId,

      message: message.trim(),

      repliedBy: req.user._id,

      adminName: String(
        req.user.name ||
        req.user.username ||
        "MusePath Administrator"
      ).slice(0, 100),

      emailStatus: {
        status: "pending",
        attempts: 0,
      },
    };

    // ======================================
    // Save Reply Before Sending
    // ======================================

    const contact =
      await Contact.findByIdAndUpdate(
        id,
        {
          $push: {
            replies: reply,
          },
        },
        {
          new: true,
          runValidators: true,
        }
      );

    if (!contact) {
      return res.status(404).json({
        message: "Contact message not found.",
      });
    }

    // ======================================
    // Send Email
    // ======================================

    let result;

    try {
      result = await sendContactReply(
        id,
        replyId
      );
    } catch (error) {
      console.error(
        "Reply processing incomplete:",
        String(replyId),
        error.name
      );

      return res.status(202).json({
        success: true,

        emailSent: null,

        replyId,

        message:
          "Reply saved. Email status could not be confirmed. Refresh the enquiry before retrying.",
      });
    }

    const updatedContact =
      await Contact.findById(id);

    // ======================================
    // Return Email Result
    // ======================================

    if (!result.success) {
      return res.status(202).json({
        success: true,

        emailSent: false,

        replyId,

        message:
          "Reply saved, but email sending was not completed.",

        contact: updatedContact,
      });
    }

    return res.status(201).json({
      success: true,

      emailSent: true,

      message:
        "Email reply sent successfully.",

      replyId,

      contact: updatedContact,
    });
  } catch (error) {
    next(error);
  }
}

// ========================================
// Delete Contact Message
// ========================================

export async function deleteContact(
  req,
  res,
  next
) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid contact ID.",
      });
    }

    const contact =
      await Contact.findByIdAndDelete(id);

    if (!contact) {
      return res.status(404).json({
        message: "Contact message not found.",
      });
    }

    res.json({
      success: true,

      message:
        "Contact message deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
}