import { Feedback } from "../models/index.js";

// ========================================
// Get All Feedback
// ========================================

export const getFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.find()
      .populate("exhibit", "title code image")
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.json(feedback);
  } catch (error) {
    console.error("Get Feedback Error:", error.message);

    res.status(500).json({
      message: "Unable to fetch feedback",
    });
  }
};

// ========================================
// Delete Feedback
// ========================================

export const deleteFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.findByIdAndDelete(
      req.params.id
    );

    if (!feedback) {
      return res.status(404).json({
        message: "Feedback not found",
      });
    }

    res.json({
      message: "Feedback deleted successfully",
    });
  } catch (error) {
    console.error("Delete Feedback Error:", error.message);

    res.status(500).json({
      message: "Unable to delete feedback",
    });
  }
};