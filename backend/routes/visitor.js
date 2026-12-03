import { Router } from "express";
import mongoose from "mongoose";

import {
  User,
  Exhibit,
  Feedback,
} from "../models/index.js";

import { auth } from "../middleware/auth.js";

const r = Router();

// ========================================
// Get Visitor Favorites
// ========================================

r.get("/favorites", auth, async (req, res, next) => {
  try {
    const user = await User.findById(
      req.user.id
    ).populate("favorites");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.json(user.favorites);
  } catch (error) {
    next(error);
  }
});

// ========================================
// Add or Remove Favorite
// ========================================

r.post("/favorites/:id", auth, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!(await Exhibit.exists({ _id: id }))) {
      return res.status(404).json({
        message: "Exhibit not found",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const exists = user.favorites.some(
      (item) => String(item) === id
    );

    user.favorites = exists
      ? user.favorites.filter(
          (item) => String(item) !== id
        )
      : [...user.favorites, id];

    await user.save();

    res.json({
      saved: !exists,
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// Get Visitor Tours
// ========================================

r.get("/tours", auth, async (req, res, next) => {
  try {
    const user = await User.findById(
      req.user.id
    ).populate("tours.exhibits");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.json(user.tours);
  } catch (error) {
    next(error);
  }
});

// ========================================
// Create Visitor Tour
// ========================================

r.post("/tours", auth, async (req, res, next) => {
  try {
    const { name, exhibits } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      !Array.isArray(exhibits) ||
      !exhibits.length
    ) {
      return res.status(400).json({
        message: "Tour name and exhibits required",
      });
    }

    if (exhibits.length > 30) {
      return res.status(400).json({
        message: "Maximum 30 exhibits per tour",
      });
    }

    const uniqueExhibits = [
      ...new Set(exhibits.map(String)),
    ];

    if (
      uniqueExhibits.some(
        (id) => !mongoose.isValidObjectId(id)
      )
    ) {
      return res.status(400).json({
        message: "Invalid exhibit ID",
      });
    }

    const valid = await Exhibit.countDocuments({
      _id: {
        $in: uniqueExhibits,
      },
    });

    if (valid !== uniqueExhibits.length) {
      return res.status(400).json({
        message: "Unknown exhibit",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    user.tours.push({
      name: name.trim(),
      exhibits: uniqueExhibits,
    });

    await user.save();

    res.status(201).json(user.tours.at(-1));
  } catch (error) {
    next(error);
  }
});

// ========================================
// Delete Visitor Tour
// ========================================

r.delete("/tours/:id", auth, async (req, res, next) => {
  try {
    const user = await User.findOneAndUpdate(
      {
        _id: req.user.id,
        "tours._id": req.params.id,
      },
      {
        $pull: {
          tours: {
            _id: req.params.id,
          },
        },
      },
      {
        new: true,
      }
    );

    if (!user) {
      return res.status(404).json({
        message: "Tour not found",
      });
    }

    res.json({
      message: "Tour deleted",
    });
  } catch (error) {
    next(error);
  }
});

// ========================================
// Get Exhibit Feedback
// ========================================

r.get("/feedback/:exhibitId", async (req, res, next) => {
  try {
    const feedback = await Feedback.find({
      exhibit: req.params.exhibitId,
    })
      .sort({
        createdAt: -1,
      })
      .limit(50);

    res.json(feedback);
  } catch (error) {
    next(error);
  }
});

// ========================================
// Submit Exhibit Feedback
// ========================================

r.post(
  "/feedback/:exhibitId",
  auth,
  async (req, res, next) => {
    try {
      const { rating, comment } = req.body;

      if (
        !Number.isInteger(Number(rating)) ||
        Number(rating) < 1 ||
        Number(rating) > 5 ||
        typeof comment !== "string" ||
        !comment.trim() ||
        comment.trim().length > 1000
      ) {
        return res.status(400).json({
          message:
            "Rating (1-5) and comment up to 1000 characters required",
        });
      }

      const exhibit = await Exhibit.exists({
        _id: req.params.exhibitId,
      });

      if (!exhibit) {
        return res.status(404).json({
          message: "Exhibit not found",
        });
      }

      const user = await User.findById(
        req.user.id
      ).select("name");

      if (!user) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      const feedback = await Feedback.create({
        exhibit: req.params.exhibitId,

        user: user._id,

        name: user.name,

        rating: Number(rating),

        comment: comment.trim(),
      });

      res.status(201).json(feedback);
    } catch (error) {
      next(error);
    }
  }
);

export default r;