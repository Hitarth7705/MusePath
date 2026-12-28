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

    audioText: {
  type: String,
  default: "",
  trim: true,
  maxlength: 20000,
},

audio: {
  type: String,
  default: "",
  trim: true,
  validate: {
    validator(value) {
      if (!value) return true;

      try {
        const url = new URL(value);

        return ["http:", "https:"].includes(
          url.protocol
        );
      } catch {
        return false;
      }
    },
    message: "Please enter a valid audio URL",
  },
},
    highlights: [String],

    featured: {
      type: Boolean,
      default: false,
    },
    price: {
  type: Number,
  default: 0,
  min: 0,
  validate: {
    validator: Number.isFinite,
    message: "Price must be a valid number",
  },
},

isPaid: {
  type: Boolean,
  default: false,
},
  },
  {
    timestamps: true,
  }
);
exhibitSchema.index({
  category: 1,
  featured: -1,
  title: 1,
});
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
userSchema.index({
  role: 1,
  createdAt: -1,
});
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
feedbackSchema.index({
  exhibit: 1,
  createdAt: -1,
});
export const Feedback = model("Feedback", feedbackSchema);
export { Contact } from "./Contact.js";