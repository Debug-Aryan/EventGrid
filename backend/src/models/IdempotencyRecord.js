const mongoose = require("mongoose");

const idempotencyRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    key: {
      type: String,
      required: true,
      trim: true,
      immutable: true,
    },

    requestHash: {
      type: String,
      required: true,
      immutable: true,
    },

    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      immutable: true,
    },

    responseStatus: {
      type: Number,
      required: true,
    },

    responseBody: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "idempotency_records",
  }
);

// Prevent duplicate checkout attempts
idempotencyRecordSchema.index(
  { userId: 1, key: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "IdempotencyRecord",
  idempotencyRecordSchema
);