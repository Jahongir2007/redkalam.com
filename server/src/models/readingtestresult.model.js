import mongoose from "mongoose";

const answerSchema = new mongoose.Schema(
  {
    number: {
      type: Number,
      required: true,
    },
    userAnswer: {
      type: String,
      default: "",
    },
    correctAnswer: {
      type: String,
      required: true,
    },
    correct: {
      type: Boolean,
      required: true,
    },
  },
  {
    _id: false,
  }
);

const readingTestResultSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    readingTest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ReadingTest",
      required: true,
      index: true,
    },

    score: {
      type: Number,
      required: true,
      min: 0,
    },

    totalQuestions: {
      type: Number,
      required: true,
      min: 1,
    },

    percentage: {
      type: Number,
      required: false,
      min: 0,
      max: 100,
    },

    bandScore: {
      type: Number,
      required: false,
      min: 0,
      max: 9,
    },

    answers: {
      type: [answerSchema],
      required: true,
      validate: {
        validator: (answers) => answers.length > 0,
        message: "At least one answer is required.",
      },
    },

  },
  {
    timestamps: true,
  }
);

readingTestResultSchema.index({
  user: 1,
  readingTest: 1,
});

export const ReadingTestResult = mongoose.model("ReadingTestResult", readingTestResultSchema);