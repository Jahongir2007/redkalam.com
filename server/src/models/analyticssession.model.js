import mongoose from "mongoose";

const analyticsSessionSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },

    anonymousId: {
      type: String,
      index: true,
    },

    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },

    lastActivityAt: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },

    endedAt: {
      type: Date,
    },

    durationSeconds: {
      type: Number,
      default: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },

    userAgent: String,

    ip: String,

    device: String,

    browser: String,

    os: String,
  },
  {
    timestamps: true,
  }
);

export const AnalyticsSession = mongoose.model(
  "AnalyticsSession",
  analyticsSessionSchema
);