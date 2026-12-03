import { Router } from "express";
import { Exhibit, Feedback } from "../models/index.js";
import { auth, admin } from "../middleware/auth.js";

const r = Router();

// ================================
// Escape Special Regex Characters
// ================================

const escapeRegex = (value) => {
  return String(value)
    .slice(0, 80)
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// ================================
// Get All Exhibits
// ================================

r.get("/", async (req, res, next) => {
  try {
    const { q, category } = req.query;

    const filter = {};

    if (q) {
      const search = escapeRegex(q);

      filter.$or = [
        {
          title: {
            $regex: search,
            $options: "i",
          },
        },
        {
          code: {
            $regex: search,
            $options: "i",
          },
        },
        {
          description: {
            $regex: search,
            $options: "i",
          },
        },
      ];
    }

    if (category && category !== "All") {
      filter.category = category;
    }

    const exhibits = await Exhibit.find(filter).sort({
      featured: -1,
      title: 1,
    });

    res.json(exhibits);
  } catch (error) {
    next(error);
  }
});

// ================================
// Get Exhibit by Code
// ================================

r.get("/code/:code", async (req, res, next) => {
  try {
    const item = await Exhibit.findOne({
      code: req.params.code.toUpperCase(),
    });

    if (!item) {
      return res.status(404).json({
        message: "Exhibit code not found",
      });
    }

    res.json(item);
  } catch (error) {
    next(error);
  }
});

// ================================
// Get Exhibit by ID
// ================================

r.get("/:id", async (req, res, next) => {
  try {
    const item = await Exhibit.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        message: "Exhibit not found",
      });
    }

    res.json(item);
  } catch (error) {
    next(error);
  }
});

// ================================
// Add New Exhibit (Admin Only)
// ================================

r.post("/", auth, admin, async (req, res, next) => {
  try {
    const exhibit = await Exhibit.create(req.body);

    res.status(201).json(exhibit);
  } catch (error) {
    next(error);
  }
});

// ================================
// Update Exhibit (Admin Only)
// ================================

r.put("/:id", auth, admin, async (req, res, next) => {
  try {
    const item = await Exhibit.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!item) {
      return res.status(404).json({
        message: "Exhibit not found",
      });
    }

    res.json(item);
  } catch (error) {
    next(error);
  }
});

// ================================
// Delete Exhibit (Admin Only)
// ================================

r.delete("/:id", auth, admin, async (req, res, next) => {
  try {
    const exhibit = await Exhibit.findByIdAndDelete(
      req.params.id
    );

    if (!exhibit) {
      return res.status(404).json({
        message: "Exhibit not found",
      });
    }

    // Delete associated visitor feedback
    await Feedback.deleteMany({
      exhibit: req.params.id,
    });

    res.json({
      message: "Exhibit deleted successfully",
    });
  } catch (error) {
    next(error);
  }
});

export default r;