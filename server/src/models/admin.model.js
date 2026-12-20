import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },

    password: {
        type: Object,
        required: true,
    },

    role: {
      type: String,
      enum: [
        "super_admin",
        "content_manager",
        "reviewer",
        "admin"
      ],
      default: "content_manager",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    isDeleted: {
      type: Boolean,
      default: false
    }

    // lastLoginAt: Date,
  },
  {
    timestamps: true,
  }
);

export const Admin = mongoose.model("Admin", adminSchema);