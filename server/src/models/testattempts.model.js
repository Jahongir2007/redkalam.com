import mongoose from "mongoose";

const testAttemptSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    index: true,
  },

  testType: {
    type: String,
    enum: ["listening", "reading"],
    required: true,
    index: true,
  },

  testId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    index: true,
  },

  status: {
    type: String,
    enum: [
      "in_progress",
      "completed",
      "abandoned",
    ],
    default: "in_progress",
    index: true,
  },

  startedAt: {
    type: Date,
    default: Date.now,
  },

  lastActivityAt: Date,

  completedAt: Date,

  abandonedAt: Date,

  currentQuestion: Number,

  answeredQuestions: Number,

  bandScore: Number,
});

export const TestAttempt = mongoose.model("TestAttempt", testAttemptSchema);