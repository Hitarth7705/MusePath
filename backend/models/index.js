import mongoose from "mongoose";

const { Schema, model } = mongoose;

// ========================================
// Exhibit Schema
// ========================================

const exhibitSchema = new Schema(
  {
    code: {
      type: String,
      unique: true,
      required: true,
      uppercase: true,
      trim: true,
    },

    title: {
      type: String,
      required: true,
    },

    subtitle: String,

    era: String,

    category: String,

    location: String,

    duration: {
      type: Number,
      default: 5,
    },

    image: String,

    description: String,

    story: String,

    audioText: String,

    highlights: [String],

    featured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

export const Exhibit = model("Exhibit", exhibitSchema);

// ========================================
// User Schema
// ========================================

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: ["visitor", "admin"],
      default: "visitor",
    },

    favorites: [
      {
        type: Schema.Types.ObjectId,
        ref: "Exhibit",
      },
    ],

    tours: [
      {
        name: String,

        exhibits: [
          {
            type: Schema.Types.ObjectId,
            ref: "Exhibit",
          },
        ],

        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

export const User = model("User", userSchema);

// ========================================
// Feedback Schema
// ========================================

const feedbackSchema = new Schema(
  {
    exhibit: {
      type: Schema.Types.ObjectId,
      ref: "Exhibit",
      required: true,
    },

    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    name: {
      type: String,
      required: true,
    },

    rating: {
      type: Number,
      min: 1,
      max: 5,
      required: true,
    },

    comment: {
      type: String,
      required: true,
      maxlength: 1000,
    },
  },
  {
    timestamps: true,
  }
);

export const Feedback = model("Feedback", feedbackSchema);