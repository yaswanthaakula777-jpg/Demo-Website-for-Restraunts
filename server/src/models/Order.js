import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    tableId: { type: String, required: true },
    customerName: { type: String, required: true },
    customerPhone: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Served', 'Cancelled'],
      default: 'Pending',
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Initiated', 'Verifying', 'Paid', 'Failed', 'Rejected'],
      default: 'Pending',
    },
    paymentMethod: { type: String, default: 'UPI' },
    paymentId: { type: String, default: null },
    tableSessionId: { type: String, default: null },
    notes: { type: String, default: '' },
    items: [orderItemSchema],
    subtotal: { type: Number, required: true },
    tax: { type: Number, required: true },
    serviceCharge: { type: Number, required: true },
    total: { type: Number, required: true },
    sentToKitchen: { type: Boolean, default: false },
    sentToKitchenAt: { type: String, default: null },
    createdAt: { type: String, required: true },
  },
  { timestamps: true }
);

export const Order = mongoose.model('Order', orderSchema);
