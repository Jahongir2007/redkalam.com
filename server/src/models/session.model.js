const sessionSchema = new mongoose.Schema({
  sessionId: {
    type: String,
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
    default: Date.now,
    index: true,
  },

  lastActivityAt: {
    type: Date,
    default: Date.now,
  },

  endedAt: Date,

  durationSeconds: Number,

  ip: String,
  userAgent: String,
});

export const Session = mongoose.model("Session", sessionSchema);