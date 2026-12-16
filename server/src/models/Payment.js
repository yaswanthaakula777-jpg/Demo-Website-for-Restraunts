import mongoose from 'mongoose';

export const PAYMENT_STATUSES = [
  'PENDING',
  'INITIATED',
  'VERIFYING',
  'PAID',
  'FAILED',
  'REJECTED',
];

const auditLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    actor: { type: String, required: true },
    previousStatus: { type: String, default: null },
    nextStatus: { type: String, required: true },
    note: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    paymentId: { type: String, required: true, unique: true, index: true },
    orderId: { type: String, required: true, index: true },
    billId: { type: String, required: true, index: true },
    tableId: { type: String, required: true, index: true },
    tableSessionId: { type: String, default: null },
    customerName: { type: String, default: 'Guest' },
    amount: { type: Number, required: true, min: 0 },
    merchantName: { type: String, required: true },
    merchantUpiId: { type: String, required: true },
    paymentMethod: {
      type: String,
      enum: ['UPI', 'CASH'],
      default: 'UPI',
    },
    paymentReference: { type: String, required: true, unique: true, index: true },
    transactionId: { type: String, default: null, index: true },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'PENDING',
    },
    upiUri: { type: String, default: null },
    rejectionReason: { type: String, default: null },
    createdAt: { type: Date, default: Date.now },
    verifiedAt: { type: Date, default: null },
    verifiedBy: { type: String, default: null },
    auditLogs: { type: [auditLogSchema], default: [] },
  },
  { timestamps: true }
);

export const Payment = mongoose.model('Payment', paymentSchema);
