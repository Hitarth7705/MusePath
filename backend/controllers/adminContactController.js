import mongoose from "mongoose";
import { Contact } from "../models/index.js";

const statuses = [
  "new",
  "read",
  "replied",
  "resolved",
];

// ========================================
// Get All Contact Messages
// ========================================

export async function getContacts(req, res, next) {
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

export async function getContact(req, res, next) {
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
      message: "Contact status updated successfully.",
      contact,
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

    const contact = await Contact.findByIdAndDelete(id);

    if (!contact) {
      return res.status(404).json({
        message: "Contact message not found.",
      });
    }

    res.json({
      success: true,
      message: "Contact message deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
}