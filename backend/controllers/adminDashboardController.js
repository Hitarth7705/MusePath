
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
    // ========================================
    // Date Range
    // ========================================

    const startDate = new Date();

    startDate.setUTCHours(0, 0, 0, 0);
    startDate.setUTCDate(
      startDate.getUTCDate() - 6
    );

    const endDate = new Date(startDate);

    endDate.setUTCDate(
      endDate.getUTCDate() + 7
    );

    // ========================================
    // Fetch Database Statistics
    // ========================================

    const [
      totalExhibits,
      totalVisitors,
      totalFeedback,
      featuredExhibits,
      audioExhibits,
      paidExhibits,
      potentialExhibitRevenue,
      tourStats,
      recentExhibits,
      recentFeedback,
      recentVisitors,
      categoryStats,
      ratingStats,
      registrations,
      favoriteStats,
    ] = await Promise.all([

      Exhibit.countDocuments(),

      User.countDocuments({
        role: "visitor",
      }),

      Feedback.countDocuments(),

      Exhibit.countDocuments({
        featured: true,
      }),

      Exhibit.countDocuments({
        audioText: {
          $type: "string",
          $regex: /\S/,
        },
      }),

      // Paid exhibits

      Exhibit.countDocuments({
        isPaid: true,
        price: { $gt: 0 },
      }),

      // Potential revenue from paid exhibit prices

      Exhibit.aggregate([
        {
          $match: {
            isPaid: true,
            price: { $gt: 0 },
          },
        },
        {
          $group: {
            _id: null,
            total: {
              $sum: "$price",
            },
          },
        },
      ]),

      // Total saved tours

      User.aggregate([
        {
          $match: {
            role: "visitor",
          },
        },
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

      // Recently added exhibits

      Exhibit.find()
        .select(
          "title code category image featured createdAt"
        )
        .sort({ createdAt: -1, _id: -1 })
        .limit(6)
        .lean(),

      // Recent feedback

      Feedback.find()
        .select(
          "name rating comment exhibit createdAt"
        )
        .populate("exhibit", "title code")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      // Recently registered visitors

      User.find({
        role: "visitor",
      })
        .select("name createdAt")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      // Exhibit category distribution

      Exhibit.aggregate([
        {
          $group: {
            _id: {
              $ifNull: [
                "$category",
                "Uncategorized",
              ],
            },
            count: {
              $sum: 1,
            },
          },
        },
        {
          $sort: {
            count: -1,
            _id: 1,
          },
        },
      ]),

      // Feedback rating distribution

      Feedback.aggregate([
        {
          $match: {
            rating: {
              $in: [1, 2, 3, 4, 5],
            },
          },
        },
        {
          $group: {
            _id: "$rating",
            count: {
              $sum: 1,
            },
          },
        },
        {
          $sort: {
            _id: -1,
          },
        },
      ]),

      // Visitor registrations

      User.aggregate([
        {
          $match: {
            role: "visitor",
            createdAt: {
              $gte: startDate,
              $lt: endDate,
            },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "UTC",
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
      ]),

      // Total saved favorites

      User.aggregate([
        {
          $match: {
            role: "visitor",
          },
        },
        {
          $group: {
            _id: null,
            totalFavorites: {
              $sum: {
                $size: {
                  $ifNull: ["$favorites", []],
                },
              },
            },
          },
        },
      ]),

    ]);

    // ========================================
    // Pricing Statistics
    // ========================================

    const freeExhibits =
      totalExhibits - paidExhibits;

    const totalPotentialRevenue =
      Number(
        potentialExhibitRevenue[0]?.total || 0
      );

    // ========================================
    // Tour and Favorite Statistics
    // ========================================

    const totalTours =
      tourStats[0]?.totalTours || 0;

    const totalFavorites =
      favoriteStats[0]?.totalFavorites || 0;

    // ========================================
    // Visitor Analytics
    // ========================================

    const visitorAnalytics = [];

    for (let i = 0; i < 7; i++) {
      const date = new Date(startDate);

      date.setUTCDate(
        startDate.getUTCDate() + i
      );

      const dateKey =
        date.toISOString().split("T")[0];

      const registration =
        registrations.find(
          (item) => item._id === dateKey
        );

      visitorAnalytics.push({
        _id: dateKey,
        date: dateKey,
        visitors: registration?.visitors || 0,
      });
    }

    const weeklyVisitors =
      visitorAnalytics.reduce(
        (total, item) => total + item.visitors,
        0
      );

    // ========================================
    // Category Analytics
    // ========================================

    const categoryAnalytics =
      categoryStats.map((item) => ({
        name: item._id || "Uncategorized",
        value: item.count,
      }));

    // ========================================
    // Rating Analytics
    // ========================================

    const ratingDistribution =
      [5, 4, 3, 2, 1].map((rating) => {
        const record = ratingStats.find(
          (item) => item._id === rating
        );

        return {
          rating,
          count: record?.count || 0,
        };
      });

    const totalRatings =
      ratingDistribution.reduce(
        (total, item) => total + item.count,
        0
      );

    const weightedRatings =
      ratingDistribution.reduce(
        (total, item) =>
          total + item.rating * item.count,
        0
      );

    const averageRating =
      totalRatings > 0
        ? Number(
            (
              weightedRatings / totalRatings
            ).toFixed(1)
          )
        : 0;

    const positiveRatings =
      ratingDistribution
        .filter((item) => item.rating >= 4)
        .reduce(
          (total, item) => total + item.count,
          0
        );

    const satisfactionRate =
      totalRatings > 0
        ? Math.round(
            (positiveRatings / totalRatings) * 100
          )
        : 0;

    // ========================================
    // Collection Completion
    // ========================================

    const audioCoverage =
      totalExhibits > 0
        ? Math.round(
            (audioExhibits / totalExhibits) * 100
          )
        : 0;

    // ========================================
    // Dashboard Response
    // ========================================

    res.json({
      totalExhibits,
      totalVisitors,
      totalTours,
      totalFeedback,
      totalFavorites,

      featuredExhibits,
      audioExhibits,
      audioCoverage,

      // Pricing statistics
      paidExhibits,
      freeExhibits,
      potentialExhibitRevenue:
        Number(totalPotentialRevenue.toFixed(2)),

      totalCategories:
        categoryAnalytics.length,

      weeklyVisitors,

      averageRating,
      totalRatings,
      satisfactionRate,

      visitorAnalytics,
      categoryAnalytics,
      ratingDistribution,

      recentExhibits,
      recentFeedback,
      recentVisitors,

      updatedAt: new Date().toISOString(),
    });

  } catch (error) {
    console.error(
      "Dashboard Error:",
      error.message
    );

    res.status(500).json({
      message:
        "Unable to load dashboard statistics",
    });
  }
};
