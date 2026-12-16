import mongoose from 'mongoose';

const tableSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    zone: { type: String, required: true },
    capacity: { type: Number, required: true, default: 4 },
    status: {
      type: String,
      enum: ['Available', 'Occupied', 'Reserved', 'Cleaning'],
      default: 'Available',
    },
    waiter: { type: String, default: 'Aarav S.' },
    bookingCode: { type: String, required: true, unique: true },
    activeSessionToken: { type: String, default: null },
    currentGuests: { type: Number, default: 0 },
    lastUpdated: { type: String, default: 'Just now' },
  },
  { timestamps: true }
);

export const Table = mongoose.model('Table', tableSchema);
