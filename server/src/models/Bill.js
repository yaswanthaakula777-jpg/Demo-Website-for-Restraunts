import mongoose from 'mongoose';

const billItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true },
  },
  { _id: false }
);

const billSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    orderId: { type: String, required: true },
    tableId: { type: String, required: true },
    customerName: { type: String, required: true },
    items: [billItemSchema],
    subtotal: { type: Number, required: true },
    tax: { type: Number, required: true },
    serviceCharge: { type: Number, required: true },
    total: { type: Number, required: true },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Initiated', 'Verifying', 'Paid', 'Failed', 'Rejected'],
      default: 'Pending',
    },
    paymentMethod: { type: String, default: 'UPI' },
    paymentId: { type: String, default: null },
    paymentReference: { type: String, default: null },
    issuedAt: { type: String, required: true },
    transactionRef: { type: String, default: null },
    verifiedAt: { type: String, default: null },
    verifiedBy: { type: String, default: null },
  },
  { timestamps: true }
);

export const Bill = mongoose.model('Bill', billSchema);
