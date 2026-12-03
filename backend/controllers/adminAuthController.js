import bcrypt from "bcryptjs";

import { User } from "../models/index.js";

// ========================================
// Safe Admin Response
// ========================================

const safeAdmin = (user) => ({
  id: user.id,
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

// ========================================
// Get Admin Profile
// ========================================

export const getAdminProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || user.role !== "admin") {
      return res.status(404).json({
        message: "Admin account not found",
      });
    }

    res.json(safeAdmin(user));
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch admin profile",
    });
  }
};

// ========================================
// Update Admin Profile
// ========================================

export const updateAdminProfile = async (req, res) => {
  try {
    const { name, email } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim()
    ) {
      return res.status(400).json({
        message: "Name and email are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail,

      _id: {
        $ne: req.user.id,
      },
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already in use",
      });
    }

    const user = await User.findOneAndUpdate(
      {
        _id: req.user.id,
        role: "admin",
      },
      {
        $set: {
          name: name.trim(),
          email: normalizedEmail,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!user) {
      return res.status(404).json({
        message: "Admin account not found",
      });
    }

    res.json({
      message: "Profile updated successfully",
      user: safeAdmin(user),
      admin: safeAdmin(user),
    });
  } catch (error) {
    res.status(error.code === 11000 ? 409 : 500).json({
      message:
        error.code === 11000
          ? "Email already in use"
          : "Unable to update profile",
    });
  }
};

// ========================================
// Change Admin Password
// ========================================

export const changeAdminPassword = async (req, res) => {
  try {
    const {
      currentPassword,
      newPassword,
    } = req.body;

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      newPassword.length < 12 ||
      Buffer.byteLength(newPassword, "utf8") > 72
    ) {
      return res.status(400).json({
        message:
          "New password must contain at least 12 characters and no more than 72 bytes",
      });
    }

    const user = await User.findOne({
      _id: req.user.id,
      role: "admin",
    });

    if (!user) {
      return res.status(404).json({
        message: "Admin account not found",
      });
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        message: "Current password is incorrect",
      });
    }

    user.password = await bcrypt.hash(
      newPassword,
      12
    );

    await user.save();

    res.json({
      message: "Password changed successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to change password",
    });
  }
};