import crypto from 'crypto';
import express from 'express';
import { requireManager } from '../middleware/requireManager.js';
import { Bill } from '../models/Bill.js';
import { MenuItem } from '../models/MenuItem.js';
import { Notification } from '../models/Notification.js';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Settings } from '../models/Settings.js';
import { Table } from '../models/Table.js';
import { computeOrderTotals } from '../utils/totals.js';
import { tryCloseTableSessionIfSettled } from '../utils/tableSession.js';
import { formatPaymentSettings } from './settingsRoutes.js';

const FORBIDDEN_CREDENTIAL_KEYS = new Set([
  'upipin',
  'pin',
  'mpin',
  'otp',
  'password',
  'bankingpassword',
  'cvv',
  'cardnumber',
]);

const TX_ID_REGEX = /^[A-Z0-9._-]{6,35}$/;

function assertNoSensitiveFields(body) {
  if (!body || typeof body !== 'object') return;
  if (Array.isArray(body)) {
    body.forEach(assertNoSensitiveFields);
    return;
  }
  for (const [key, value] of Object.entries(body)) {
    if (FORBIDDEN_CREDENTIAL_KEYS.has(key.toLowerCase())) {
      const err = new Error(
        'Security policy violation: UPI PINs, OTPs, and banking passwords must never be submitted or stored.'
      );
      err.status = 400;
      throw err;
    }
    if (value && typeof value === 'object') {
      assertNoSensitiveFields(value);
    }
  }
}

/**
 * Dynamically construct NPCI UPI Intent URI strictly from backend values.
 * Format: upi://pay?pa=MERCHANT_UPI_ID&pn=RESTAURANT_NAME&am=BILL_AMOUNT&tr=UNIQUE_REFERENCE&cu=INR
 */
export function buildUpiIntentUri({ merchantUpiId, merchantName, amount, paymentReference }) {
  const formattedAmount = Number(amount).toFixed(2);
  return (
    `upi://pay?pa=${encodeURIComponent(merchantUpiId)}` +
    `&pn=${encodeURIComponent(merchantName)}` +
    `&am=${encodeURIComponent(formattedAmount)}` +
    `&tr=${encodeURIComponent(paymentReference)}` +
    `&cu=INR`
  );
}

function generateUniqueIds() {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return {
    paymentId: `PAY-${ts}-${rand}`,
    paymentReference: `AUR${ts}${rand}`.slice(0, 32),
  };
}

/**
 * Verify and recompute final payable total on backend from MenuItem/Order & Settings.
 * Never trusts an amount supplied by the frontend.
 */
async function resolveAuthoritativeBillAmount(order, bill, settings) {
  const itemIds = [...new Set((order.items || []).map((i) => i.id).filter(Boolean))];
  const dbMenuItems = itemIds.length
    ? await MenuItem.find({ id: { $in: itemIds } }).lean()
    : [];
  const menuMap = new Map(dbMenuItems.map((m) => [m.id, m]));

  const verifiedItems = (order.items || []).map((item) => {
    const dbItem = menuMap.get(item.id);
    return {
      id: item.id,
      name: dbItem ? dbItem.name : item.name,
      price: dbItem ? Number(dbItem.price) : Number(item.price),
      quantity: Number(item.quantity),
    };
  });

  const breakdown = computeOrderTotals(
    verifiedItems,
    settings?.taxRate ?? 5,
    settings?.serviceChargeRate ?? 5
  );

  // Sync Bill/Order totals if settings tax changed before payment initiation
  if (bill && Number(bill.total) !== breakdown.total) {
    await Bill.updateOne({ id: bill.id }, { $set: breakdown });
    await Order.updateOne({ id: order.id }, { $set: breakdown });
  }

  return Number(breakdown.total.toFixed(2));
}

async function buildCustomerPaymentPayload(paymentDoc, extras = {}) {
  const payment = typeof paymentDoc.toObject === 'function' ? paymentDoc.toObject() : paymentDoc;
  const [order, bill, table, settings] = await Promise.all([
    extras.order ? Promise.resolve(extras.order) : Order.findOne({ id: payment.orderId }).lean(),
    extras.bill ? Promise.resolve(extras.bill) : Bill.findOne({ id: payment.billId }).lean(),
    extras.table
      ? Promise.resolve(extras.table)
      : Table.findOne({ id: payment.tableId }, { bookingCode: 0, activeSessionToken: 0 }).lean(),
    extras.settings ? Promise.resolve(extras.settings) : Settings.findOne({ key: 'default' }).lean(),
  ]);

  return {
    payment,
    upiUri: payment.paymentMethod === 'UPI' ? payment.upiUri : null,
    order,
    bill,
    table,
    sessionClosed: table?.status === 'Available',
    paymentSettings: formatPaymentSettings(settings),
  };
}

// ============================================================================
// Customer & Shared Payment Routes -> mounted at /api/payments
// ============================================================================
const customerPaymentRouter = express.Router();

customerPaymentRouter.post('/initiate', async (req, res, next) => {
  try {
    assertNoSensitiveFields(req.body);
    const { orderId, paymentMethod = 'UPI', tableSessionId = null } = req.body;

    if (!orderId) {
      return res.status(400).json({ error: 'orderId is required to initiate payment.' });
    }

    const normalizedMethod = String(paymentMethod).trim().toUpperCase();
    if (!['UPI', 'CASH'].includes(normalizedMethod)) {
      return res.status(400).json({ error: 'paymentMethod must be UPI or CASH.' });
    }

    const [order, settings] = await Promise.all([
      Order.findOne({ id: String(orderId).trim() }),
      Settings.findOne({ key: 'default' }).lean(),
    ]);

    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    let bill = await Bill.findOne({ orderId: order.id });
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found for this order.' });
    }

    const paymentSettings = formatPaymentSettings(settings);
    if (normalizedMethod === 'UPI' && !paymentSettings.upiEnabled) {
      return res.status(400).json({ error: 'UPI payments are currently disabled by the manager.' });
    }
    if (normalizedMethod === 'CASH' && !paymentSettings.cashEnabled) {
      return res.status(400).json({ error: 'Cash payments are currently disabled by the manager.' });
    }

    const existingPaid = await Payment.findOne({
      orderId: order.id,
      paymentStatus: 'PAID',
    }).lean();

    if (existingPaid || bill.paymentStatus === 'Paid' || order.paymentStatus === 'Paid') {
      return res.status(409).json({
        error: `Order ${order.id} has already been paid and verified.`,
        ...(existingPaid ? await buildCustomerPaymentPayload(existingPaid, { order: order.toObject(), bill: bill.toObject(), settings }) : {}),
      });
    }

    // Backend always calculates final payable amount; any client-sent amount is ignored
    const authoritativeAmount = await resolveAuthoritativeBillAmount(order, bill, settings);
    if (authoritativeAmount <= 0) {
      return res.status(400).json({ error: 'Bill total must be greater than zero.' });
    }

    const table = await Table.findOne({ id: order.tableId }).lean();
    const resolvedSessionId = tableSessionId || order.tableSessionId || table?.activeSessionToken || null;

    // Check if an active non-terminal payment already exists for this order
    let payment = await Payment.findOne({
      orderId: order.id,
      paymentStatus: { $in: ['PENDING', 'INITIATED', 'VERIFYING'] },
    }).sort({ createdAt: -1 });

    // Do not silently overwrite a payment already awaiting verification with a submitted UTR
    if (payment && payment.paymentStatus === 'VERIFYING' && payment.paymentMethod === 'UPI' && payment.transactionId && normalizedMethod === 'UPI') {
      return res.json(await buildCustomerPaymentPayload(payment, { settings }));
    }

    const { paymentId, paymentReference } = generateUniqueIds();
    const targetStatus = normalizedMethod === 'CASH' ? 'VERIFYING' : 'INITIATED';
    const upiUri =
      normalizedMethod === 'UPI'
        ? buildUpiIntentUri({
            merchantUpiId: paymentSettings.merchantUpiId,
            merchantName: paymentSettings.merchantName,
            amount: authoritativeAmount,
            paymentReference,
          })
        : null;

    if (payment && payment.paymentStatus !== 'VERIFYING') {
      const prevStatus = payment.paymentStatus;
      payment.paymentMethod = normalizedMethod;
      payment.amount = authoritativeAmount;
      payment.merchantName = paymentSettings.merchantName;
      payment.merchantUpiId = paymentSettings.merchantUpiId;
      payment.paymentReference = paymentReference;
      payment.upiUri = upiUri;
      payment.paymentStatus = targetStatus;
      payment.rejectionReason = null;
      payment.tableSessionId = resolvedSessionId;
      payment.auditLogs.push({
        action: 'PAYMENT_REINITIATED',
        actor: order.customerName || 'Customer',
        previousStatus: prevStatus,
        nextStatus: targetStatus,
        note:
          normalizedMethod === 'UPI'
            ? `Generated UPI Intent URI (${paymentReference}) for ₹${authoritativeAmount.toFixed(2)}.`
            : `Switched to Cash settlement for ₹${authoritativeAmount.toFixed(2)}.`,
      });
      await payment.save();
    } else {
      payment = await Payment.create({
        paymentId,
        orderId: order.id,
        billId: bill.id,
        tableId: order.tableId,
        tableSessionId: resolvedSessionId,
        customerName: order.customerName || 'Guest',
        amount: authoritativeAmount,
        merchantName: paymentSettings.merchantName,
        merchantUpiId: paymentSettings.merchantUpiId,
        paymentMethod: normalizedMethod,
        paymentReference,
        transactionId: null,
        paymentStatus: targetStatus,
        upiUri,
        auditLogs: [
          {
            action: 'PAYMENT_INITIATED',
            actor: order.customerName || 'Customer',
            previousStatus: 'PENDING',
            nextStatus: targetStatus,
            note:
              normalizedMethod === 'UPI'
                ? `Generated native UPI Intent (${paymentReference}) for ₹${authoritativeAmount.toFixed(2)}.`
                : `Requested Cash payment for ₹${authoritativeAmount.toFixed(2)}. Awaiting cashier verification.`,
          },
        ],
      });
    }

    const orderPaymentStatus = targetStatus === 'VERIFYING' ? 'Verifying' : 'Initiated';
    const displayMethod = normalizedMethod === 'CASH' ? 'Cash' : 'UPI';

    order.paymentStatus = orderPaymentStatus;
    order.paymentMethod = displayMethod;
    order.paymentId = payment.paymentId;
    await order.save();

    bill.paymentStatus = orderPaymentStatus;
    bill.paymentMethod = displayMethod;
    bill.paymentId = payment.paymentId;
    bill.paymentReference = payment.paymentReference;
    await bill.save();

    if (normalizedMethod === 'CASH') {
      await Notification.create({
        id: `NOTIF-${Date.now().toString().slice(-6)}`,
        title: `Cash Payment Requested (${order.tableId})`,
        message: `${order.customerName} on ${order.tableId} chose Cash (₹${authoritativeAmount.toFixed(2)}) for ${order.id}. Verify & collect payment.`,
        type: 'order',
        time: 'Just now',
        read: false,
      });
    }

    const sanitizedTable = table ? { ...table } : null;
    if (sanitizedTable) {
      delete sanitizedTable.bookingCode;
      delete sanitizedTable.activeSessionToken;
    }

    res.status(201).json(
      await buildCustomerPaymentPayload(payment, {
        order: order.toObject(),
        bill: bill.toObject(),
        table: sanitizedTable,
        settings,
      })
    );
  } catch (err) {
    next(err);
  }
});

customerPaymentRouter.post('/submit-reference', async (req, res, next) => {
  try {
    assertNoSensitiveFields(req.body);
    const { paymentId, transactionId } = req.body;

    if (!paymentId) {
      return res.status(400).json({ error: 'paymentId is required.' });
    }

    const cleanTxId = String(transactionId || '').trim().toUpperCase();
    if (!TX_ID_REGEX.test(cleanTxId)) {
      return res.status(400).json({
        error:
          'Enter a valid UPI Transaction Reference / UTR (6 to 35 alphanumeric characters, e.g. 435128901234).',
      });
    }

    const payment = await Payment.findOne({ paymentId: String(paymentId).trim() });
    if (!payment) {
      return res.status(404).json({ error: 'Payment record not found.' });
    }

    if (payment.paymentStatus === 'PAID') {
      return res.status(409).json({
        error: 'This payment has already been verified and marked PAID.',
      });
    }

    if (payment.paymentMethod !== 'UPI') {
      return res.status(400).json({
        error: 'Transaction reference submission is only applicable for UPI payments.',
      });
    }

    // Reject duplicate transaction reference already approved or pending verification elsewhere
    const duplicate = await Payment.findOne({
      transactionId: cleanTxId,
      paymentId: { $ne: payment.paymentId },
      paymentStatus: { $in: ['VERIFYING', 'PAID'] },
    }).lean();

    if (duplicate) {
      return res.status(409).json({
        error: `Transaction reference ${cleanTxId} is already associated with another payment (${duplicate.orderId}). Duplicate transaction references cannot be reused.`,
      });
    }

    const previousStatus = payment.paymentStatus;
    payment.transactionId = cleanTxId;
    payment.paymentStatus = 'VERIFYING';
    payment.rejectionReason = null;
    payment.auditLogs.push({
      action: 'REFERENCE_SUBMITTED',
      actor: payment.customerName || 'Customer',
      previousStatus,
      nextStatus: 'VERIFYING',
      note: `Customer submitted UPI UTR/Reference ${cleanTxId}. Awaiting manual cashier bank confirmation.`,
    });
    await payment.save();

    await Promise.all([
      Order.updateOne(
        { id: payment.orderId },
        { $set: { paymentStatus: 'Verifying', paymentMethod: 'UPI', paymentId: payment.paymentId } }
      ),
      Bill.updateOne(
        { id: payment.billId },
        {
          $set: {
            paymentStatus: 'Verifying',
            paymentMethod: 'UPI',
            paymentId: payment.paymentId,
            transactionRef: cleanTxId,
          },
        }
      ),
      Notification.create({
        id: `NOTIF-${Date.now().toString().slice(-6)}`,
        title: `UPI Verification Pending (${payment.tableId})`,
        message: `${payment.customerName} submitted UTR ${cleanTxId} for ₹${Number(payment.amount).toFixed(2)} (${payment.orderId}). Verify in bank account before approving.`,
        type: 'order',
        time: 'Just now',
        read: false,
      }),
    ]);

    const payload = await buildCustomerPaymentPayload(payment);
    res.json({
      ...payload,
      message:
        'UPI transaction reference submitted. Awaiting manual cashier verification in the restaurant bank account.',
    });
  } catch (err) {
    next(err);
  }
});

customerPaymentRouter.get('/status/:paymentId', async (req, res, next) => {
  try {
    const payment = await Payment.findOne({ paymentId: String(req.params.paymentId).trim() }).lean();
    if (!payment) {
      return res.status(404).json({ error: 'Payment not found.' });
    }
    res.json(await buildCustomerPaymentPayload(payment));
  } catch (err) {
    next(err);
  }
});

customerPaymentRouter.get('/by-order/:orderId', async (req, res, next) => {
  try {
    const cleanOrderId = String(req.params.orderId).trim();
    const [order, bill, settings, latestPayment] = await Promise.all([
      Order.findOne({ id: cleanOrderId }).lean(),
      Bill.findOne({ orderId: cleanOrderId }).lean(),
      Settings.findOne({ key: 'default' }).lean(),
      Payment.findOne({ orderId: cleanOrderId }).sort({ createdAt: -1 }).lean(),
    ]);

    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const table = await Table.findOne(
      { id: order.tableId },
      { bookingCode: 0, activeSessionToken: 0 }
    ).lean();

    res.json({
      payment: latestPayment || null,
      upiUri: latestPayment?.paymentMethod === 'UPI' ? latestPayment.upiUri : null,
      order,
      bill,
      table,
      sessionClosed: table?.status === 'Available',
      paymentSettings: formatPaymentSettings(settings),
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// Cashier & Manager Verification Routes -> mounted at /api/admin/payments
// ============================================================================
const adminPaymentRouter = express.Router();

adminPaymentRouter.use(requireManager);

adminPaymentRouter.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'ALL') {
      filter.paymentStatus = String(req.query.status).toUpperCase();
    }

    const [payments, allPayments] = await Promise.all([
      Payment.find(filter).sort({ createdAt: -1 }).lean(),
      Payment.find({}, { paymentStatus: 1, amount: 1 }).lean(),
    ]);

    const summary = {
      totalCount: allPayments.length,
      verifyingCount: allPayments.filter((p) => p.paymentStatus === 'VERIFYING').length,
      initiatedCount: allPayments.filter((p) => p.paymentStatus === 'INITIATED').length,
      paidCount: allPayments.filter((p) => p.paymentStatus === 'PAID').length,
      rejectedCount: allPayments.filter((p) => p.paymentStatus === 'REJECTED').length,
      settledAmount: allPayments
        .filter((p) => p.paymentStatus === 'PAID')
        .reduce((sum, p) => sum + Number(p.amount || 0), 0),
    };

    res.json({ payments, summary });
  } catch (err) {
    next(err);
  }
});

adminPaymentRouter.patch('/:paymentId/verify', async (req, res, next) => {
  try {
    const payment = await Payment.findOne({ paymentId: String(req.params.paymentId).trim() });
    if (!payment) {
      return res.status(404).json({ error: 'Payment record not found.' });
    }

    // Prevent duplicate approvals
    if (payment.paymentStatus === 'PAID') {
      return res.status(409).json({
        error: 'Duplicate approval blocked: this payment has already been verified and marked PAID.',
      });
    }

    if (!['VERIFYING', 'INITIATED'].includes(payment.paymentStatus)) {
      return res.status(400).json({
        error: `Cannot approve payment in ${payment.paymentStatus} status.`,
      });
    }

    if (payment.paymentMethod === 'UPI' && !payment.transactionId) {
      return res.status(400).json({
        error:
          'Customer has not submitted a UPI transaction reference / UTR yet. Require the transaction reference before approving.',
      });
    }

    // Enforce global uniqueness of approved transaction references
    if (payment.transactionId) {
      const duplicatePaid = await Payment.findOne({
        transactionId: payment.transactionId,
        paymentId: { $ne: payment.paymentId },
        paymentStatus: 'PAID',
      }).lean();

      if (duplicatePaid) {
        return res.status(409).json({
          error: `Duplicate transaction reference detected: ${payment.transactionId} was already approved for ${duplicatePaid.orderId}.`,
        });
      }
    }

    const actor = req.manager?.name || req.manager?.email || 'Manager';
    const verifiedDate = new Date();
    const verifiedIso = verifiedDate.toISOString();
    const previousStatus = payment.paymentStatus;
    const note =
      String(req.body?.note || '').trim() ||
      `Cashier verified ₹${Number(payment.amount).toFixed(2)} ${payment.paymentMethod} receipt.`;

    payment.paymentStatus = 'PAID';
    payment.verifiedAt = verifiedDate;
    payment.verifiedBy = actor;
    payment.rejectionReason = null;
    payment.auditLogs.push({
      action: 'PAYMENT_APPROVED',
      actor,
      previousStatus,
      nextStatus: 'PAID',
      note,
      timestamp: verifiedDate,
    });
    await payment.save();

    const displayMethod = payment.paymentMethod === 'CASH' ? 'Cash' : 'UPI';
    const refToRecord = payment.transactionId || payment.paymentReference;

    const existingOrder = await Order.findOne({ id: payment.orderId }).lean();
    const nextOrderStatus =
      existingOrder?.status === 'Pending' ? 'Confirmed' : existingOrder?.status;

    const [updatedOrder, updatedBill] = await Promise.all([
      Order.findOneAndUpdate(
        { id: payment.orderId },
        {
          $set: {
            paymentStatus: 'Paid',
            paymentMethod: displayMethod,
            paymentId: payment.paymentId,
            ...(nextOrderStatus ? { status: nextOrderStatus } : {}),
          },
        },
        { new: true }
      ).lean(),
      Bill.findOneAndUpdate(
        { id: payment.billId },
        {
          $set: {
            paymentStatus: 'Paid',
            paymentMethod: displayMethod,
            paymentId: payment.paymentId,
            paymentReference: payment.paymentReference,
            transactionRef: refToRecord,
            verifiedAt: verifiedIso,
            verifiedBy: actor,
          },
        },
        { new: true }
      ).lean(),
    ]);

    // Close active table session when all outstanding bills are paid AND service is complete
    const tableClosed = await tryCloseTableSessionIfSettled(payment.tableId);

    await Notification.create({
      id: `NOTIF-${Date.now().toString().slice(-6)}`,
      title: `Payment Verified (${payment.orderId} • ${payment.tableId})`,
      message: `${actor} approved ₹${Number(payment.amount).toFixed(2)} (${displayMethod}, Ref: ${refToRecord}).${tableClosed ? ` ${payment.tableId} session closed & table released.` : ''}`,
      type: 'order',
      time: 'Just now',
      read: false,
    });

    res.json({
      payment: payment.toObject(),
      order: updatedOrder,
      bill: updatedBill,
      tableClosed,
      message: tableClosed
        ? `Payment approved and ${payment.tableId} session closed for the next customer.`
        : 'Payment approved and digital receipt unlocked.',
    });
  } catch (err) {
    next(err);
  }
});

adminPaymentRouter.patch('/:paymentId/reject', async (req, res, next) => {
  try {
    const payment = await Payment.findOne({ paymentId: String(req.params.paymentId).trim() });
    if (!payment) {
      return res.status(404).json({ error: 'Payment record not found.' });
    }

    if (payment.paymentStatus === 'PAID') {
      return res.status(409).json({
        error: 'Cannot reject a payment that has already been approved and marked PAID.',
      });
    }

    const actor = req.manager?.name || req.manager?.email || 'Manager';
    const reason =
      String(req.body?.reason || '').trim() ||
      'Payment could not be confirmed in the bank statement. Please verify the reference number and try again.';
    const rejectedDate = new Date();
    const previousStatus = payment.paymentStatus;

    payment.paymentStatus = 'REJECTED';
    payment.rejectionReason = reason;
    payment.verifiedAt = rejectedDate;
    payment.verifiedBy = actor;
    payment.auditLogs.push({
      action: 'PAYMENT_REJECTED',
      actor,
      previousStatus,
      nextStatus: 'REJECTED',
      note: reason,
      timestamp: rejectedDate,
    });
    await payment.save();

    const [updatedOrder, updatedBill] = await Promise.all([
      Order.findOneAndUpdate(
        { id: payment.orderId },
        { $set: { paymentStatus: 'Rejected' } },
        { new: true }
      ).lean(),
      Bill.findOneAndUpdate(
        { id: payment.billId },
        { $set: { paymentStatus: 'Rejected' } },
        { new: true }
      ).lean(),
      Notification.create({
        id: `NOTIF-${Date.now().toString().slice(-6)}`,
        title: `Payment Rejected (${payment.orderId})`,
        message: `${actor} rejected ${payment.paymentId}: ${reason}`,
        type: 'alert',
        time: 'Just now',
        read: false,
      }),
    ]);

    res.json({
      payment: payment.toObject(),
      order: updatedOrder,
      bill: updatedBill,
      message: 'Payment rejected. Customer notified to resubmit reference or use fallback.',
    });
  } catch (err) {
    next(err);
  }
});

export { customerPaymentRouter, adminPaymentRouter };
