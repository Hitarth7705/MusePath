import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import { Contact } from "../models/index.js";

import {
  sendContactEmails,
} from "../services/contactEmailService.js";

import {
  getReferenceId,
} from "../templates/emailTemplates.js";

const router = Router();

// ========================================
// Allowed Subjects
// ========================================

const subjects = [
  "General enquiry",
  "Visitor support",
  "Technical issue",
  "Feedback",
  "Collaboration",
  "Other",
];

// ========================================
// Contact Form Rate Limiting
// ========================================

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 5,

  standardHeaders: "draft-7",

  legacyHeaders: false,

  message: {
    success: false,

    message:
      "Too many contact submissions. Please try again after 15 minutes.",
  },
});

// ========================================
// Submit Contact Message
// ========================================

router.post(
  "/",
  contactLimiter,
  async (req, res, next) => {
    try {
      const {
        name,
        email,
        subject,
        message,
        website,
      } = req.body || {};

      // ====================================
      // Honeypot Spam Protection
      // ====================================

      if (website) {
        return res.status(400).json({
          message: "Invalid submission.",
        });
      }

      // ====================================
      // Validate Required Fields
      // ====================================

      if (
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof subject !== "string" ||
        typeof message !== "string"
      ) {
        return res.status(400).json({
          message: "All fields are required.",
        });
      }

      const cleanName = name.trim();

      const cleanEmail =
        email.trim().toLowerCase();

      const cleanSubject = subject.trim();

      const cleanMessage = message.trim();

      // ====================================
      // Validate Name
      // ====================================

      if (
        cleanName.length < 2 ||
        cleanName.length > 100
      ) {
        return res.status(400).json({
          message:
            "Name must contain 2–100 characters.",
        });
      }

      // ====================================
      // Validate Email
      // ====================================

      if (
        cleanEmail.length > 254 ||
        !/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(
          cleanEmail
        )
      ) {
        return res.status(400).json({
          message:
            "Please enter a valid email address.",
        });
      }

      // ====================================
      // Validate Subject
      // ====================================

      if (!subjects.includes(cleanSubject)) {
        return res.status(400).json({
          message:
            "Please select a valid subject.",
        });
      }

      // ====================================
      // Validate Message
      // ====================================

      if (
        cleanMessage.length < 10 ||
        cleanMessage.length > 2000
      ) {
        return res.status(400).json({
          message:
            "Message must contain 10–2000 characters.",
        });
      }

      // ====================================
      // Limit Recent Enquiries Per Email
      // ====================================

      const recentSubmissions =
        await Contact.countDocuments({
          email: cleanEmail,

          createdAt: {
            $gte: new Date(
              Date.now() - 60 * 60 * 1000
            ),
          },
        });

      if (recentSubmissions >= 3) {
        return res.status(429).json({
          success: false,

          message:
            "Too many recent enquiries. Please try again later.",
        });
      }

      // ====================================
      // Save Contact Message First
      // ====================================

      const contact = await Contact.create({
        name: cleanName,

        email: cleanEmail,

        subject: cleanSubject,

        message: cleanMessage,

        status: "new",

        adminNotification: {
          status: "pending",
          attempts: 0,
        },

        visitorConfirmation: {
          status: "pending",
          attempts: 0,
        },
      });

      const referenceId =
        getReferenceId(contact);

      console.log(
        "New contact enquiry saved:",
        referenceId
      );

      // ====================================
      // Return Successful Response
      // ====================================

      res.status(201).json({
        success: true,

        message:
          "Your message has been submitted successfully.",

        referenceId,
      });

      // ====================================
      // Send Emails Without Blocking Visitor
      // ====================================

      void sendContactEmails(contact).catch(
        (error) => {
          console.error(
            "Contact email processing failed:",
            referenceId,
            error.name
          );
        }
      );
    } catch (error) {
      next(error);
    }
  }
);

export default router;