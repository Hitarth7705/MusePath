import { Router } from "express";

import { auth, admin } from "../middleware/auth.js";
import {
  getAdminPayments,
} from "../controllers/adminPaymentsController.js";
import {
  getAdminProfile,
  updateAdminProfile,
  changeAdminPassword,
} from "../controllers/adminAuthController.js";

import {
  getDashboardStats,
} from "../controllers/adminDashboardController.js";
import {
  retryContactEmail,
  retryReplyEmail,
} from "../controllers/contactEmailRetryController.js";
import {
  getExhibits,
  createExhibit,
  updateExhibit,
  deleteExhibit,
  generateExhibitQR,
} from "../controllers/adminExhibitController.js";

import {
  getTours,
  createTour,
  updateTour,
  deleteTour,
} from "../controllers/adminTourController.js";

import {
  getVisitors,
} from "../controllers/adminVisitorController.js";

import {
  getFeedback,
  deleteFeedback,
} from "../controllers/adminFeedbackController.js";

import {
  getContacts,
  getContact,
  updateContactStatus,
  deleteContact,
  replyToContact,
} from "../controllers/adminContactController.js";

const router = Router();

// ========================================
// Protect All Admin Routes
// ========================================

router.use(auth, admin);

// ========================================
// Dashboard
// ========================================

router.get("/dashboard", getDashboardStats);
// ========================================
// Payment Management
// ========================================

router.get("/payments", getAdminPayments);
// ========================================
// Admin Profile
// ========================================

router.get("/profile", getAdminProfile);

router.put("/profile", updateAdminProfile);

router.put("/password", changeAdminPassword);

// ========================================
// Exhibit Management
// ========================================

router.get("/exhibits", getExhibits);

router.post("/exhibits", createExhibit);

router.put("/exhibits/:id", updateExhibit);

router.delete("/exhibits/:id", deleteExhibit);

// ========================================
// QR Code Management
// ========================================

router.get(
  "/exhibits/:id/qr",
  generateExhibitQR
);

// ========================================
// Tour Management
// ========================================

router.get("/tours", getTours);

router.post("/tours", createTour);

router.put("/tours/:id", updateTour);

router.delete("/tours/:id", deleteTour);

// ========================================
// Visitor Management
// ========================================

router.get("/visitors", getVisitors);

// ========================================
// Feedback Management
// ========================================

router.get("/feedback", getFeedback);

router.delete("/feedback/:id", deleteFeedback);

// ========================================
// Contact Message Management
// ========================================
// ========================================
// Contact Message Management
// ========================================

router.get(
  "/contacts",
  getContacts
);

router.get(
  "/contacts/:id",
  getContact
);

router.patch(
  "/contacts/:id/status",
  updateContactStatus
);

router.post(
  "/contacts/:id/reply",
  replyToContact
);

// Retry Admin or Visitor Notification

router.post(
  "/contacts/:id/retry-email",
  retryContactEmail
);

// Retry Existing Admin Reply

router.post(
  "/contacts/:id/replies/:replyId/retry",
  retryReplyEmail
);

router.delete(
  "/contacts/:id",
  deleteContact
);

export default router;