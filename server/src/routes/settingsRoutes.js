import express from 'express';
import { requireManager } from '../middleware/requireManager.js';
import { Notification } from '../models/Notification.js';
import { Settings } from '../models/Settings.js';

const router = express.Router();

const UPI_VPA_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,64}$/;

export function formatPaymentSettings(settingsDoc) {
  const s = settingsDoc || {};
  return {
    merchantName: s.merchantName || 'AAKULA YASWANTH',
    merchantUpiId: s.upiId || '8886123253@ybl',
    upiEnabled: s.upiEnabled !== false,
    cashEnabled: s.cashEnabled !== false,
    currencySymbol: s.currencySymbol || '₹',
    taxRate: Number(s.taxRate ?? 5),
    serviceChargeRate: Number(s.serviceChargeRate ?? 5),
    restaurantName: s.restaurantName || 'Aurum Bistro & Sky Lounge',
  };
}

router.get('/', async (req, res, next) => {
  try {
    const settings = await Settings.findOne({ key: 'default' }).lean();
    res.json(settings || {});
  } catch (err) {
    next(err);
  }
});

router.get('/payment', async (req, res, next) => {
  try {
    const settings = await Settings.findOne({ key: 'default' }).lean();
    res.json(formatPaymentSettings(settings));
  } catch (err) {
    next(err);
  }
});

router.put('/payment', requireManager, async (req, res, next) => {
  try {
    const existing = await Settings.findOne({ key: 'default' }).lean();
    const rawName = req.body.merchantName ?? existing?.merchantName ?? existing?.restaurantName;
    const rawUpi = req.body.merchantUpiId ?? req.body.upiId ?? existing?.upiId;
    const merchantName = String(rawName || '').trim();
    const merchantUpiId = String(rawUpi || '').trim();
    const upiEnabled =
      req.body.upiEnabled !== undefined
        ? Boolean(req.body.upiEnabled)
        : existing?.upiEnabled !== false;
    const cashEnabled =
      req.body.cashEnabled !== undefined
        ? Boolean(req.body.cashEnabled)
        : existing?.cashEnabled !== false;

    if (!merchantName || merchantName.length > 100) {
      return res.status(400).json({ error: 'Valid Merchant Name is required (1–100 characters).' });
    }
    if (!upiEnabled && !cashEnabled) {
      return res.status(400).json({
        error: 'Enable at least one payment method (UPI or Cash) so customers can settle bills.',
      });
    }
    if (upiEnabled && !UPI_VPA_REGEX.test(merchantUpiId)) {
      return res.status(400).json({
        error: 'Enter a valid Merchant UPI ID (e.g. restaurant@okaxis or merchant@icici).',
      });
    }

    const updated = await Settings.findOneAndUpdate(
      { key: 'default' },
      {
        $set: {
          merchantName,
          upiId: merchantUpiId,
          upiEnabled,
          cashEnabled,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();

    await Notification.create({
      id: `NOTIF-${Date.now().toString().slice(-6)}`,
      title: 'Payment Settings Updated',
      message: `${merchantName} (${merchantUpiId}) • UPI: ${upiEnabled ? 'ON' : 'OFF'}, Cash: ${cashEnabled ? 'ON' : 'OFF'}.`,
      type: 'table',
      time: 'Just now',
      read: false,
    });

    res.json({
      ...formatPaymentSettings(updated),
      settings: updated,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/', requireManager, async (req, res, next) => {
  try {
    const allowedFields = [
      'restaurantName',
      'tagline',
      'address',
      'phone',
      'gstin',
      'taxRate',
      'serviceChargeRate',
      'merchantName',
      'upiId',
      'upiEnabled',
      'cashEnabled',
      'currencySymbol',
      'gpsGeofenceEnabled',
      'restaurantLat',
      'restaurantLng',
      'allowedRadiusMeters',
      'soundAlerts',
      'autoConfirmTableOrders',
    ];
    const patch = { key: 'default' };
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        patch[key] = req.body[key];
      }
    }

    const updated = await Settings.findOneAndUpdate(
      { key: 'default' },
      { $set: patch },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();

    await Notification.create({
      id: `NOTIF-${Date.now().toString().slice(-6)}`,
      title: 'System Settings Updated',
      message: 'Restaurant configuration saved to MongoDB.',
      type: 'table',
      time: 'Just now',
      read: false,
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

export default router;
