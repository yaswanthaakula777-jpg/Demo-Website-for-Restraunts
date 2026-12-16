import mongoose from 'mongoose';

const menuItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true },
    prepTime: { type: Number, default: 15 },
    rating: { type: Number, default: 4.8 },
    calories: { type: Number, default: 450 },
    isVeg: { type: Boolean, default: true },
    isBestseller: { type: Boolean, default: false },
    spiceLevel: { type: String, default: 'Mild' },
    modelType: { type: String, default: 'platter' },
    image: { type: String, required: true },
    description: { type: String, default: '' },
    available: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const MenuItem = mongoose.model('MenuItem', menuItemSchema);
