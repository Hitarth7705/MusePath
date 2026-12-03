import {
  Exhibit,
  User,
  Feedback,
} from "../models/index.js";

// ========================================
// Admin Dashboard Statistics
// ========================================

export const getDashboardStats = async (req, res) => {
  try {
    const [
      totalExhibits,
      totalVisitors,
      totalFeedback,
      tourStats,
      recentExhibits,
      recentFeedback,
    ] = await Promise.all([
      Exhibit.countDocuments(),

      User.countDocuments({
        role: "visitor",
      }),

      Feedback.countDocuments(),

      User.aggregate([
        {
          $group: {
            _id: null,

            totalTours: {
              $sum: {
                $size: {
                  $ifNull: ["$tours", []],
                },
              },
            },
          },
        },
      ]),

      Exhibit.find()
        .sort({ createdAt: -1 })
        .limit(5),

      Feedback.find()
        .populate("exhibit", "title code")
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const totalTours = tourStats[0]?.totalTours || 0;

    // ========================================
    // Last Seven Days Visitor Analytics
    // ========================================

    const startDate = new Date();

    startDate.setUTCHours(0, 0, 0, 0);
    startDate.setUTCDate(startDate.getUTCDate() - 6);

    const registrations = await User.aggregate([
      {
        $match: {
          role: "visitor",

          createdAt: {
            $gte: startDate,
          },
        },
      },

      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
            },
          },

          visitors: {
            $sum: 1,
          },
        },
      },

      {
        $sort: {
          _id: 1,
        },
      },
    ]);

    const visitorAnalytics = [];

    for (let i = 0; i < 7; i++) {
      const date = new Date(startDate);

      date.setUTCDate(startDate.getUTCDate() + i);

      const dateKey = date.toISOString().split("T")[0];

      const registration = registrations.find(
        (item) => item._id === dateKey
      );

      visitorAnalytics.push({
        _id: dateKey,

        date: dateKey,

        visitors: registration?.visitors || 0,
      });
    }

    // ========================================
    // Dashboard Response
    // ========================================

    res.json({
      totalExhibits,
      totalTours,
      totalVisitors,
      totalFeedback,
      recentExhibits,
      recentFeedback,
      visitorAnalytics,
    });
  } catch (error) {
    console.error("Dashboard Error:", error.message);

    res.status(500).json({
      message: "Unable to load dashboard statistics",
    });
  }
};