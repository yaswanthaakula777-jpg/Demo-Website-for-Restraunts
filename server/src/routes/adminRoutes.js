import express from 'express';
import { requireManager } from '../middleware/requireManager.js';
import { Bill } from '../models/Bill.js';
import { Customer } from '../models/Customer.js';
import { MenuItem } from '../models/MenuItem.js';
import { Notification } from '../models/Notification.js';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Settings } from '../models/Settings.js';
import { Table } from '../models/Table.js';
import { resetAndSeedDatabase } from '../seed/seedRunner.js';
import { verifyManagerToken } from '../utils/auth.js';

const router = express.Router();

// Full bootstrap payload: manager-only data withheld from unauthenticated requests
router.get('/bootstrap', async (req, res, next) => {
  try {
    const token =
      req.headers['x-manager-token'] || req.headers.authorization?.replace('Bearer ', '');
    const isManager = Boolean(verifyManagerToken(token));
    const includeCodes = req.query.includeCodes === 'true' && isManager;
    const tableProjection = includeCodes ? {} : { bookingCode: 0, activeSessionToken: 0 };

    const [tables, menuItems, orders, settings] = await Promise.all([
      Table.find({}, tableProjection).sort({ id: 1 }).lean(),
      MenuItem.find({}).sort({ id: 1 }).lean(),
      Order.find({}).sort({ createdAt: -1 }).lean(),
      Settings.findOne({ key: 'default' }).lean(),
    ]);

    let bills = [];
    let customers = [];
    let notifications = [];
    let payments = [];
    if (isManager) {
      [bills, customers, notifications, payments] = await Promise.all([
        Bill.find({}).sort({ issuedAt: -1 }).lean(),
        Customer.find({}).sort({ totalSpent: -1 }).lean(),
        Notification.find({}).sort({ _id: -1 }).limit(30).lean(),
        Payment.find({}).sort({ createdAt: -1 }).lean(),
      ]);
    }

    res.json({
      tables,
      menuItems,
      orders,
      bills,
      customers,
      notifications,
      payments,
      settings,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-seed', requireManager, async (req, res, next) => {
  try {
    const payload = await resetAndSeedDatabase();
    res.json({ ok: true, ...payload });
  } catch (err) {
    next(err);
  }
});

export default router;
