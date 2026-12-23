const mongoose = require("mongoose");

const simulatorMessageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["assistant", "user"],
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1200,
    },
  },
  { _id: false, timestamps: true }
);

const simulatorSessionSchema = new mongoose.Schema(
  {
    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    scenarioId: {
      type: String,
      enum: [
        "job-interview",
        "international-meeting",
        "negotiation",
        "workplace-conflict",
      ],
      required: true,
    },

    messages: {
      type: [simulatorMessageSchema],
      default: [],
    },

    status: {
      type: String,
      enum: ["active", "completed", "expired"],
      default: "active",
      required: true,
    },

    feedback: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    processingToken: {
      type: String,
      default: null,
    },

    processingUntil: {
      type: Date,
      default: null,
    },

    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

// Efficiently retrieve a learner's recent sessions.
simulatorSessionSchema.index({
  learner: 1,
  createdAt: -1,
});

// Automatically remove expired session documents.
simulatorSessionSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

module.exports = mongoose.model(
  "SimulatorSession",
  simulatorSessionSchema
);