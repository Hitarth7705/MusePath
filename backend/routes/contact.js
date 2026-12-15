import { Router } from "express";
import { Contact } from "../models/index.js";

const router = Router();

const subjects = [
  "General enquiry",
  "Visitor support",
  "Technical issue",
  "Feedback",
  "Collaboration",
  "Other",
];

// ========================================
// Basic Rate Limiting
// ========================================

const requests = new Map();

const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 5;

const cleanupTimer = setInterval(() => {
  const now = Date.now();

  for (const [key, value] of requests) {
    if (value.expires <= now) {
      requests.delete(key);
    }
  }
}, WINDOW_MS);

cleanupTimer.unref();

function contactLimiter(req, res, next) {
  const key = req.ip || "unknown";
  const now = Date.now();

  let record = requests.get(key);

  if (!record || record.expires <= now) {
    record = {
      count: 0,
      expires: now + WINDOW_MS,
    };
  }

  if (record.count >= MAX_REQUESTS) {
    res.set(
      "Retry-After",
      String(Math.ceil((record.expires - now) / 1000))
    );

    return res.status(429).json({
      message:
        "Too many submissions. Please try again later.",
    });
  }

  record.count++;
  requests.set(key, record);

  next();
}

// ========================================
// Submit Contact Message
// ========================================

router.post("/", contactLimiter, async (req, res, next) => {
  try {
    const {
      name,
      email,
      subject,
      message,
      website,
    } = req.body || {};

    // Honeypot spam protection
    if (website) {
      return res.status(400).json({
        message: "Invalid submission.",
      });
    }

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
    const cleanEmail = email.trim().toLowerCase();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (
      cleanName.length < 2 ||
      cleanName.length > 100
    ) {
      return res.status(400).json({
        message: "Name must contain 2–100 characters.",
      });
    }

    if (
      cleanEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    if (!subjects.includes(cleanSubject)) {
      return res.status(400).json({
        message: "Please select a valid subject.",
      });
    }

    if (
      cleanMessage.length < 10 ||
      cleanMessage.length > 2000
    ) {
      return res.status(400).json({
        message:
          "Message must contain 10–2000 characters.",
      });
    }

    await Contact.create({
      name: cleanName,
      email: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
      status: "new",
    });

    return res.status(201).json({
      success: true,
      message: "Your message has been submitted successfully.",
    });
  } catch (error) {
    next(error);
  }
});

export default router;