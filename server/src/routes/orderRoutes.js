import express from 'express';
import { requireManager } from '../middleware/requireManager.js';
import { Bill } from '../models/Bill.js';
import { Customer } from '../models/Customer.js';
import { MenuItem } from '../models/MenuItem.js';
import { Notification } from '../models/Notification.js';
import { Order } from '../models/Order.js';
import { Settings } from '../models/Settings.js';
import { Table } from '../models/Table.js';
import { computeOrderTotals } from '../utils/totals.js';
import { tryCloseTableSessionIfSettled } from '../utils/tableSession.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const orders = await Order.find({}).sort({ createdAt: -1 }).lean();
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const order = await Order.findOne({ id: req.params.id }).lean();
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    res.json(order);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const {
      customerName,
      customerPhone = '',
      tableId,
      notes = '',
      paymentMethod = 'UPI',
      items = [],
    } = req.body;

    if (!customerName || !tableId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'customerName, tableId, and items are required.' });
    }

    const settings = (await Settings.findOne({ key: 'default' }).lean()) || {
      taxRate: 5,
      serviceChargeRate: 5,
      autoConfirmTableOrders: false,
      upiEnabled: true,
      cashEnabled: true,
    };

    const normalizedMethod = String(paymentMethod).toUpperCase() === 'CASH' ? 'Cash' : 'UPI';
    if (normalizedMethod === 'UPI' && settings.upiEnabled === false) {
      return res.status(400).json({ error: 'UPI payments are currently disabled by the restaurant.' });
    }
    if (normalizedMethod === 'Cash' && settings.cashEnabled === false) {
      return res.status(400).json({ error: 'Cash payments are currently disabled by the restaurant.' });
    }

    // Look up authoritative menu item prices from MongoDB (never trust client-sent prices)
    const itemIds = [...new Set(items.map((i) => String(i.id || '').trim()).filter(Boolean))];
    const dbMenuItems = await MenuItem.find({ id: { $in: itemIds } }).lean();
    const menuMap = new Map(dbMenuItems.map((m) => [m.id, m]));

    const orderItems = [];
    for (const rawItem of items) {
      const dbItem = menuMap.get(String(rawItem.id || '').trim());
      const qty = Math.floor(Number(rawItem.quantity));
      if (!dbItem || !Number.isFinite(qty) || qty < 1 || qty > 100) {
        return res.status(400).json({ error: `Invalid menu item or quantity for ${rawItem.id || 'item'}.` });
      }
      orderItems.push({
        id: dbItem.id,
        name: dbItem.name,
        price: Number(dbItem.price),
        quantity: qty,
      });
    }

    const breakdown = computeOrderTotals(
      orderItems,
      settings.taxRate,
      settings.serviceChargeRate
    );

    const [orderCount, billCount, table] = await Promise.all([
      Order.countDocuments(),
      Bill.countDocuments(),
      Table.findOne({ id: tableId }).lean(),
    ]);

    let orderSeq = 1001 + orderCount;
    while (await Order.exists({ id: `ORD-${orderSeq}` })) {
      orderSeq += 1;
    }
    let billSeq = billCount + 1;
    while (await Bill.exists({ id: `INV-2026-${String(billSeq).padStart(3, '0')}` })) {
      billSeq += 1;
    }

    const orderId = `ORD-${orderSeq}`;
    const billId = `INV-2026-${String(billSeq).padStart(3, '0')}`;
    const nowIso = new Date().toISOString();

    const order = await Order.create({
      id: orderId,
      tableId,
      tableSessionId: table?.activeSessionToken || null,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      status: settings.autoConfirmTableOrders ? 'Confirmed' : 'Pending',
      paymentStatus: 'Pending',
      paymentMethod: normalizedMethod,
      notes: notes.trim(),
      items: orderItems,
      ...breakdown,
      createdAt: nowIso,
    });

    const bill = await Bill.create({
      id: billId,
      orderId,
      tableId,
      customerName: customerName.trim(),
      items: orderItems,
      ...breakdown,
      paymentStatus: 'Pending',
      paymentMethod: normalizedMethod,
      issuedAt: nowIso,
      transactionRef: null,
    });

    await Table.updateOne(
      { id: tableId },
      { $set: { status: 'Occupied', lastUpdated: 'Just now' } }
    );

    const existingCust = await Customer.findOne({
      $or: [
        ...(customerPhone.trim() ? [{ phone: customerPhone.trim() }] : []),
        { name: new RegExp(`^${customerName.trim()}$`, 'i') },
      ],
    });

    if (existingCust) {
      existingCust.visits += 1;
      existingCust.totalSpent += breakdown.total;
      await existingCust.save();
    } else {
      const custCount = await Customer.countDocuments();
      await Customer.create({
        id: `CUST-${String(custCount + 1).padStart(2, '0')}`,
        name: customerName.trim(),
        phone: customerPhone.trim() || '+91 98000 00000',
        visits: 1,
        totalSpent: breakdown.total,
        favoriteDish: orderItems[0]?.name || 'Chef Special',
        tier: 'Member',
      });
    }

    await Notification.create({
      id: `NOTIF-${Date.now().toString().slice(-6)}`,
      title: `New Table Order ${orderId}`,
      message: `${tableId} • ${customerName.trim()} ordered ${orderItems.length} item(s) worth ₹${breakdown.total}.`,
      type: 'order',
      time: 'Just now',
      read: false,
    });

    res.status(201).json({ order: order.toObject(), bill: bill.toObject() });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/send-to-kitchen', requireManager, async (req, res, next) => {
  try {
    const nowIso = new Date().toISOString();
    const order = await Order.findOneAndUpdate(
      { id: req.params.id },
      {
        $set: {
          status: 'Preparing',
          sentToKitchen: true,
          sentToKitchenAt: nowIso,
        },
      },
      { new: true }
    ).lean();

    if (!order) return res.status(404).json({ error: 'Order not found.' });

    const dishList = order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ');
    await Notification.create({
      id: `NOTIF-${Date.now().toString().slice(-6)}`,
      title: `Sent to Kitchen: ${order.id} (${order.tableId})`,
      message: `Manager dispatched ${order.tableId} items to kitchen: ${dishList}.`,
      type: 'kitchen',
      time: 'Just now',
      read: false,
    });

    res.json(order);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', requireManager, async (req, res, next) => {
  try {
    const { status } = req.body;
    const update = { status };
    if (status === 'Preparing') {
      update.sentToKitchen = true;
      update.sentToKitchenAt = new Date().toISOString();
    }
    const order = await Order.findOneAndUpdate(
      { id: req.params.id },
      { $set: update },
      { new: true }
    ).lean();

    if (!order) return res.status(404).json({ error: 'Order not found.' });

    let tableClosed = false;
    if (status === 'Served' || status === 'Cancelled') {
      tableClosed = await tryCloseTableSessionIfSettled(order.tableId);
    }

    await Notification.create({
      id: `NOTIF-${Date.now().toString().slice(-6)}`,
      title: `Order ${order.id} → ${status}`,
      message: tableClosed
        ? `Service complete and all bills paid — ${order.tableId} session closed for next guest.`
        : `Kitchen & floor status updated to ${status}.`,
      type: 'kitchen',
      time: 'Just now',
      read: false,
    });

    res.json({ ...order, tableClosed });
  } catch (err) {
    next(err);
  }
});

export default router;
