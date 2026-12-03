import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { User } from "../models/index.js";
import { auth } from "../middleware/auth.js";

const r = Router();

// ========================================
// Safe User Response
// ========================================

const safe = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});

// ========================================
// Generate JWT Token
// ========================================

const token = (user) =>
  jwt.sign(
    {
      id: user.id,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d",
      algorithm: "HS256",
    }
  );

// ========================================
// Visitor Registration
// ========================================

r.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message:
          "Name, email and password (8+ characters, maximum 72 bytes) required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(
      password,
      12
    );

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: "visitor",
    });

    res.status(201).json({
      user: safe(user),
      token: token(user),
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// Common Admin and Visitor Login
// ========================================

r.post("/login", async (req, res, next) => {
  try {
    const email = String(req.body.email || "")
      .toLowerCase()
      .trim();

    const password = String(req.body.password || "");

    const user = await User.findOne({
      email,
    });

    if (
      !user ||
      !(await bcrypt.compare(password, user.password))
    ) {
      return res.status(401).json({
        message: "Incorrect email or password",
      });
    }

    res.json({
      user: safe(user),
      token: token(user),
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// Get Current Authenticated User
// ========================================

r.get("/me", auth, (req, res) => {
  res.json(safe(req.user));
});

export default r;