import mongoose from 'mongoose';

const managerSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    username: { type: String, required: true, unique: true, lowercase: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    role: { type: String, default: 'Manager' },
  },
  { timestamps: true }
);

export const Manager = mongoose.model('Manager', managerSchema);
