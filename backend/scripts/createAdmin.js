import "dotenv/config";

import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { User } from "../models/index.js";

// ========================================
// Create Administrator
// ========================================

async function createAdmin() {
  try {
    const {
      MONGO_URI,
      ADMIN_NAME,
      ADMIN_EMAIL,
      ADMIN_PASSWORD,
    } = process.env;

    if (
      !MONGO_URI ||
      !ADMIN_NAME?.trim() ||
      !ADMIN_EMAIL?.trim() ||
      !ADMIN_PASSWORD
    ) {
      throw new Error(
        "Required admin environment variables are missing"
      );
    }

    if (
      ADMIN_PASSWORD.length < 8 ||
      Buffer.byteLength(ADMIN_PASSWORD, "utf8") > 72
    ) {
      throw new Error(
        "Admin password must contain at least 12 characters and no more than 72 bytes"
      );
    }

    await mongoose.connect(MONGO_URI);

    console.log("MongoDB connected successfully");

    const email = ADMIN_EMAIL.toLowerCase().trim();

    const existingUser = await User.findOne({
      email,
    });

    if (existingUser) {
      if (existingUser.role === "admin") {
        console.log("Admin account already exists");
      } else {
        throw new Error(
          "Email belongs to an existing visitor. Use a different admin email."
        );
      }

      return;
    }

    const hashedPassword = await bcrypt.hash(
      ADMIN_PASSWORD,
      12
    );

    const user = await User.create({
      name: ADMIN_NAME.trim(),
      email,
      password: hashedPassword,
      role: "admin",
    });

    console.log("==============================");
    console.log("Admin created successfully");
    console.log("Name:", user.name);
    console.log("Email:", user.email);
    console.log("Role:", user.role);
    console.log("==============================");
  } catch (error) {
    console.error("Admin creation failed:", error.message);

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin();