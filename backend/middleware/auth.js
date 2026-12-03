import jwt from "jsonwebtoken";

import { User } from "../models/index.js";

// ========================================
// Authentication Middleware
// ========================================

export async function auth(req, res, next) {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Please sign in",
      });
    }

    const token = authorization.slice(7).trim();

    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET,
      {
        algorithms: ["HS256"],
      }
    );

    const user = await User.findById(
      payload.id
    ).select("-password");

    if (!user) {
      return res.status(401).json({
        message: "Account not found",
      });
    }

    req.user = user;

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
}

// ========================================
// Admin Authorization Middleware
// ========================================

export function admin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      message: "Admin access required",
    });
  }

  next();
}