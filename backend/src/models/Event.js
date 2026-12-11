const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    eventCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    venue: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      enum: ["CONCERT", "CONFERENCE", "SPORTS", "THEATRE"],
    },

    startTime: {
      type: Date,
      required: true,
    },

    endTime: {
      type: Date,
      required: true,
    },

    ticketPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    totalSeats: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Total seats must be an integer.",
      },
    },

    availableSeats: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Available seats must be an integer.",
      },
    },

    adminStatus: {
      type: String,
      enum: ["PUBLISHED", "CANCELLED"],
      default: "PUBLISHED",
      required: true,
    },

    cancellationReason: {
      type: String,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "events",
  }
);

// Event-level validation
eventSchema.pre("validate", function () {
  if (
    this.startTime &&
    this.endTime &&
    this.endTime <= this.startTime
  ) {
    this.invalidate(
      "endTime",
      "End time must be after start time."
    );
  }

  if (
    this.totalSeats != null &&
    this.availableSeats != null &&
    this.availableSeats > this.totalSeats
  ) {
    this.invalidate(
      "availableSeats",
      "Available seats cannot exceed total seats."
    );
  }
});

// Search and filtering indexes
eventSchema.index({ startTime: 1 });
eventSchema.index({ category: 1, startTime: 1 });
eventSchema.index({ venue: 1 });
eventSchema.index({ name: "text" });

module.exports = mongoose.model("Event", eventSchema);