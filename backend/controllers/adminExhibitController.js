import {
  Exhibit,
  Feedback,
  User,
} from "../models/index.js";

import QRCode from "qrcode";

// ========================================
// Allowed Exhibit Fields
// ========================================

const allowedFields = [
  "code",
  "title",
  "subtitle",
  "era",
  "category",
  "location",
  "duration",
  "image",
  "description",
  "story",
  "audioText",
  "audio",
  "highlights",
  "featured",
  "price",
"isPaid",
];

// ========================================
// Extract Valid Exhibit Data
// ========================================

const getExhibitData = (body) => {
  const data = Object.fromEntries(
    allowedFields
      .filter((field) =>
        Object.prototype.hasOwnProperty.call(body, field)
      )
      .map((field) => [field, body[field]])
  );

  if (typeof data.code === "string") {
    data.code = data.code.trim().toUpperCase();
  }

  if (typeof data.highlights === "string") {
    data.highlights = data.highlights
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return data;
};

// ========================================
// Get All Exhibits
// ========================================

export const getExhibits = async (req, res) => {
  try {
    const exhibits = await Exhibit.find().sort({
      createdAt: -1,
    });

    res.json(exhibits);
  } catch (error) {
    console.error("Get Exhibits Error:", error.message);

    res.status(500).json({
      message: "Unable to fetch exhibits",
    });
  }
};

// ========================================
// Create Exhibit
// ========================================


export const createExhibit = async (req, res) => {
  try {
    const data = getExhibitData(req.body);

    // Validate required fields.

    if (
      typeof data.code !== "string" ||
      !data.code.trim()
    ) {
      return res.status(400).json({
        message: "Exhibit code is required",
      });
    }

    if (
      typeof data.title !== "string" ||
      !data.title.trim()
    ) {
      return res.status(400).json({
        message: "Exhibit title is required",
      });
    }

    // Normalize exhibit code.

    data.code = data.code.trim().toUpperCase();

    data.title = data.title.trim();

    // Check whether the code already exists.

    const existingExhibit = await Exhibit.exists({
      code: data.code,
    });

    if (existingExhibit) {
      return res.status(409).json({
        message: "Exhibit code already exists",
      });
    }

    // Create the exhibit.

    const exhibit = await Exhibit.create(data);

    return res.status(201).json({
      message: "Exhibit created successfully",
      exhibit,
    });

  } catch (error) {

    // Database-level duplicate protection.

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Exhibit code already exists",
      });
    }

    if (
      error.name === "ValidationError" ||
      error.name === "CastError"
    ) {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error(
      "Create Exhibit Error:",
      error.message
    );

    return res.status(500).json({
      message: "Unable to create exhibit",
    });
  }
};

// ========================================
// Update Exhibit
// ========================================

export const updateExhibit = async (req, res) => {
  try {
    const data = getExhibitData(req.body);

    // Verify that the exhibit exists.

    const currentExhibit = await Exhibit.findById(
      req.params.id
    );

    if (!currentExhibit) {
      return res.status(404).json({
        message: "Exhibit not found",
      });
    }

    // Validate and check exhibit code.

    if (data.code !== undefined) {

      if (
        typeof data.code !== "string" ||
        !data.code.trim()
      ) {
        return res.status(400).json({
          message: "Exhibit code is required",
        });
      }

      data.code = data.code.trim().toUpperCase();

      const duplicateExhibit = await Exhibit.exists({
        code: data.code,

        // Exclude the current exhibit.

        _id: {
          $ne: currentExhibit._id,
        },
      });

      if (duplicateExhibit) {
        return res.status(409).json({
          message: "Exhibit code already exists",
        });
      }
    }

    // Validate exhibit title.

    if (data.title !== undefined) {

      if (
        typeof data.title !== "string" ||
        !data.title.trim()
      ) {
        return res.status(400).json({
          message: "Exhibit title is required",
        });
      }

      data.title = data.title.trim();
    }

    // Update the exhibit.

    const exhibit = await Exhibit.findByIdAndUpdate(
      req.params.id,
      {
        $set: data,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!exhibit) {
      return res.status(404).json({
        message: "Exhibit not found",
      });
    }

    return res.status(200).json({
      message: "Exhibit updated successfully",
      exhibit,
    });

  } catch (error) {

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Exhibit code already exists",
      });
    }

    if (
      error.name === "ValidationError" ||
      error.name === "CastError"
    ) {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error(
      "Update Exhibit Error:",
      error.message
    );

    return res.status(500).json({
      message: "Unable to update exhibit",
    });
  }
};

// ========================================
// Delete Exhibit
// ========================================

export const deleteExhibit = async (req, res) => {
  try {
    const exhibit = await Exhibit.findByIdAndDelete(
      req.params.id
    );

    if (!exhibit) {
      return res.status(404).json({
        message: "Exhibit not found",
      });
    }

    await Promise.all([
      // Delete related feedback
      Feedback.deleteMany({
        exhibit: exhibit._id,
      }),

      // Remove exhibit from visitor favorites
      User.updateMany(
        {
          favorites: exhibit._id,
        },
        {
          $pull: {
            favorites: exhibit._id,
          },
        }
      ),

      // Remove exhibit from visitor tours
      User.updateMany(
        {
          "tours.exhibits": exhibit._id,
        },
        {
          $pull: {
            "tours.$[].exhibits": exhibit._id,
          },
        }
      ),
    ]);

    res.json({
      message: "Exhibit deleted successfully",
    });
  } catch (error) {
    console.error("Delete Exhibit Error:", error.message);

    res.status(500).json({
      message: "Unable to delete exhibit",
    });
  }
};

// ========================================
// Generate Exhibit QR Code
// ========================================

export const generateExhibitQR = async (req, res) => {
  try {
    const exhibit = await Exhibit.findById(req.params.id);

    if (!exhibit) {
      return res.status(404).json({
        message: "Exhibit not found",
      });
    }

    const clientURL =
      process.env.PUBLIC_FRONTEND_URL ||
      process.env.CLIENT_URL?.split(",")[0].trim() ||
      "http://localhost:5173";

    const exhibitURL =
      `${clientURL.replace(/\/$/, "")}/exhibit/` +
      exhibit._id;

    const qrCode = await QRCode.toDataURL(exhibitURL, {
      width: 400,
      margin: 2,
      errorCorrectionLevel: "H",
    });

    res.json({
      title: exhibit.title,
      code: exhibit.code,
      url: exhibitURL,
      qrCode,
    });
  } catch (error) {
    console.error("QR Generation Error:", error.message);

    res.status(500).json({
      message: "QR generation failed",
    });
  }
};