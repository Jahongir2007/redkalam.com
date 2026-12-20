import mongoose from "mongoose";

const analyticsEventSchema = new mongoose.Schema(
  {
    event: {
      type: String,
      required: true,
      index: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },

    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    testType: {
      type: String,
      enum: ["listening", "reading"],
      index: true,
    },

    testId: {
      type: mongoose.Schema.Types.ObjectId,
      index: true,
    },

    anonymousId: {
      type: String,
      index: true,
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
    },

    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: false,
  }
);

export const AnalyticsEvent = mongoose.model("AnalyticsEvent", analyticsEventSchema);