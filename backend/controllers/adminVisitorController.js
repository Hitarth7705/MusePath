import { User } from "../models/index.js";

// ========================================
// Get All Registered Visitors
// ========================================

export const getVisitors = async (req, res) => {
  try {
    const users = await User.find({
      role: "visitor",
    })
      .select("name email role favorites tours createdAt")
      .sort({ createdAt: -1 })
      .lean();

    const visitors = users.map((user) => ({
      _id: user._id,

      name: user.name,

      email: user.email,

      role: user.role,

      totalFavorites: user.favorites?.length || 0,

      totalTours: user.tours?.length || 0,

      createdAt: user.createdAt,
    }));

    res.json(visitors);
  } catch (error) {
    console.error("Get Visitors Error:", error.message);

    res.status(500).json({
      message: "Unable to fetch visitors",
    });
  }
};