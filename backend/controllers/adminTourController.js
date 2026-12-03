import mongoose from "mongoose";
import { User, Exhibit } from "../models/index.js";

// ========================================
// Validate Tour Data
// ========================================

const validateTour = async (name, exhibits) => {
  if (
    typeof name !== "string" ||
    !name.trim() ||
    !Array.isArray(exhibits) ||
    exhibits.length === 0
  ) {
    throw new Error("Tour name and exhibits are required");
  }

  if (exhibits.length > 30) {
    throw new Error("Maximum 30 exhibits per tour");
  }

  const exhibitIds = [...new Set(exhibits.map(String))];

  if (
    exhibitIds.some(
      (id) => !mongoose.isValidObjectId(id)
    )
  ) {
    throw new Error("Invalid exhibit ID");
  }

  const validExhibits = await Exhibit.countDocuments({
    _id: {
      $in: exhibitIds,
    },
  });

  if (validExhibits !== exhibitIds.length) {
    throw new Error("Unknown exhibit selected");
  }

  return {
    name: name.trim(),
    exhibits: exhibitIds,
  };
};

// ========================================
// Get All Visitor Tours
// ========================================

export const getTours = async (req, res) => {
  try {
    const users = await User.find({
      "tours.0": {
        $exists: true,
      },
    })
      .select("name email tours")
      .populate(
        "tours.exhibits",
        "title code image duration category"
      )
      .lean();

    const tours = users.flatMap((user) =>
      user.tours.map((tour) => ({
        _id: tour._id,

        name: tour.name,

        title: tour.name,

        exhibits: tour.exhibits.filter(Boolean),

        totalExhibits: tour.exhibits.filter(Boolean).length,

        duration: tour.exhibits
          .filter(Boolean)
          .reduce(
            (total, exhibit) =>
              total + (exhibit.duration || 0),
            0
          ),

        createdAt: tour.createdAt,

        userId: user._id,

        visitorName: user.name,

        visitorEmail: user.email,
      }))
    );

    tours.sort(
      (a, b) =>
        new Date(b.createdAt) - new Date(a.createdAt)
    );

    res.json(tours);
  } catch (error) {
    console.error("Get Tours Error:", error.message);

    res.status(500).json({
      message: "Unable to fetch tours",
    });
  }
};

// ========================================
// Create Tour for Visitor
// ========================================

export const createTour = async (req, res) => {
  try {
    const {
      userId,
      name,
      title,
      exhibits,
    } = req.body;

    if (
      !userId ||
      !mongoose.isValidObjectId(userId)
    ) {
      return res.status(400).json({
        message: "Select a valid visitor",
      });
    }

    const user = await User.findOne({
      _id: userId,
      role: "visitor",
    });

    if (!user) {
      return res.status(404).json({
        message: "Visitor not found",
      });
    }

    const tourData = await validateTour(
      name || title,
      exhibits
    );

    user.tours.push(tourData);

    await user.save();

    res.status(201).json({
      message: "Tour created successfully",

      tour: user.tours.at(-1),
    });
  } catch (error) {
    console.error("Create Tour Error:", error.message);

    res.status(400).json({
      message: error.message,
    });
  }
};

// ========================================
// Update Existing Tour
// ========================================

export const updateTour = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      name,
      title,
      exhibits,
    } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid tour ID",
      });
    }

    const user = await User.findOne({
      "tours._id": id,
    });

    if (!user) {
      return res.status(404).json({
        message: "Tour not found",
      });
    }

    const tour = user.tours.id(id);

    const tourData = await validateTour(
      name ?? title ?? tour.name,
      exhibits ?? tour.exhibits
    );

    tour.name = tourData.name;

    tour.exhibits = tourData.exhibits;

    await user.save();

    res.json({
      message: "Tour updated successfully",
      tour,
    });
  } catch (error) {
    console.error("Update Tour Error:", error.message);

    res.status(400).json({
      message: error.message,
    });
  }
};

// ========================================
// Delete Tour
// ========================================

export const deleteTour = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid tour ID",
      });
    }

    const user = await User.findOneAndUpdate(
      {
        "tours._id": id,
      },
      {
        $pull: {
          tours: {
            _id: id,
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
      message: "Tour deleted successfully",
    });
  } catch (error) {
    console.error("Delete Tour Error:", error.message);

    res.status(500).json({
      message: "Unable to delete tour",
    });
  }
};