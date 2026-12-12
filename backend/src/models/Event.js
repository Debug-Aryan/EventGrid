import mongoose from 'mongoose';
import { EVENT_ADMIN_STATUS, EVENT_CATEGORIES } from '../constants/events.js';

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
      default: '',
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
      enum: Object.values(EVENT_CATEGORIES),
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
        message: 'Total seats must be an integer.',
      },
    },

    availableSeats: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Available seats must be an integer.',
      },
    },

    adminStatus: {
      type: String,
      enum: Object.values(EVENT_ADMIN_STATUS),
      default: EVENT_ADMIN_STATUS.PUBLISHED,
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
    collection: 'events',
  }
);

// Event-level validation
eventSchema.pre('validate', function () {
  if (this.startTime && this.endTime && this.endTime <= this.startTime) {
    this.invalidate('endTime', 'End time must be after start time.');
  }

  if (
    this.totalSeats != null &&
    this.availableSeats != null &&
    this.availableSeats > this.totalSeats
  ) {
    this.invalidate('availableSeats', 'Available seats cannot exceed total seats.');
  }
});

// Search and filtering indexes
eventSchema.index({ adminStatus: 1, endTime: 1 });
eventSchema.index({ startTime: 1 });
eventSchema.index({ category: 1, startTime: 1 });
eventSchema.index({ venue: 1 });
eventSchema.index({ name: 'text' });

eventSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Event', eventSchema);
