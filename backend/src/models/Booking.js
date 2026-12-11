const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      immutable: true,
    },

    ticketCount: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Ticket count must be a whole number.",
      },
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },

    bookedAt: {
      type: Date,
      required: true,
      default: Date.now,
      immutable: true,
    },

    status: {
      type: String,
      enum: ["CONFIRMED", "CANCELLED"],
      default: "CONFIRMED",
      required: true,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    refundStatus: {
      type: String,
      enum: ["REFUNDED", null],
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "bookings",
  }
);

// Price snapshot validation
bookingSchema.pre("validate", function () {
  if (
    this.ticketCount != null &&
    this.unitPrice != null &&
    this.totalPrice != null
  ) {
    const expectedTotal = this.ticketCount * this.unitPrice;

    if (this.totalPrice !== expectedTotal) {
      this.invalidate(
        "totalPrice",
        "Total price must equal ticket count multiplied by unit price."
      );
    }
  }
});

// Booking query indexes
bookingSchema.index({ userId: 1, bookedAt: -1 });
bookingSchema.index({ eventId: 1, status: 1 });
bookingSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model("Booking", bookingSchema);