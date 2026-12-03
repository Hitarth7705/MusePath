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
  "highlights",
  "featured",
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

    const exhibit = await Exhibit.create(data);

    res.status(201).json({
      message: "Exhibit created successfully",
      exhibit,
    });
  } catch (error) {
    res.status(error.code === 11000 ? 409 : 400).json({
      message:
        error.code === 11000
          ? "Exhibit code already exists"
          : error.message,
    });
  }
};

// ========================================
// Update Exhibit
// ========================================

export const updateExhibit = async (req, res) => {
  try {
    const data = getExhibitData(req.body);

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

    res.json({
      message: "Exhibit updated successfully",
      exhibit,
    });
  } catch (error) {
    res.status(error.code === 11000 ? 409 : 400).json({
      message:
        error.code === 11000
          ? "Exhibit code already exists"
          : error.message,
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