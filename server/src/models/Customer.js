import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    phone: { type: String, default: '+91 98000 00000' },
    visits: { type: Number, default: 1 },
    totalSpent: { type: Number, default: 0 },
    favoriteDish: { type: String, default: 'Chef Special' },
    tier: { type: String, default: 'Member' },
  },
  { timestamps: true }
);

export const Customer = mongoose.model('Customer', customerSchema);
