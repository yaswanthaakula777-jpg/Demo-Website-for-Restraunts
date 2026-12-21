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
    merchantUpiId: s.upiId || '7680820549@ybl',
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

function validateGpsPatch(body, existing) {
  const lat =
    body.restaurantLat !== undefined ? Number(body.restaurantLat) : Number(existing?.restaurantLat);
  const lng =
    body.restaurantLng !== undefined ? Number(body.restaurantLng) : Number(existing?.restaurantLng);
  const radius =
    body.allowedRadiusMeters !== undefined
      ? Number(body.allowedRadiusMeters)
      : Number(existing?.allowedRadiusMeters);

  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    return { error: 'Restaurant Latitude must be between -90 and 90.' };
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    return { error: 'Restaurant Longitude must be between -180 and 180.' };
  }
  if (!Number.isFinite(radius) || radius < 10 || radius > 100000) {
    return { error: 'Allowed GPS radius must be between 10m and 100,000m (100km).' };
  }

  const patch = {
    gpsGeofenceEnabled:
      body.gpsGeofenceEnabled !== undefined
        ? Boolean(body.gpsGeofenceEnabled)
        : existing?.gpsGeofenceEnabled !== false,
    gpsLocationName:
      body.gpsLocationName !== undefined
        ? String(body.gpsLocationName || 'Main Restaurant').trim().slice(0, 80) || 'Main Restaurant'
        : existing?.gpsLocationName || 'Main Restaurant',
    restaurantLat: Number(lat.toFixed(7)),
    restaurantLng: Number(lng.toFixed(7)),
    allowedRadiusMeters: Math.round(radius),
  };

  if (Array.isArray(body.savedGpsLocations)) {
    const cleaned = [];
    for (const loc of body.savedGpsLocations.slice(0, 20)) {
      const locLat = Number(loc?.lat);
      const locLng = Number(loc?.lng);
      const locRadius = Number(loc?.radiusMeters ?? 100);
      const locName = String(loc?.name || '').trim().slice(0, 80);
      if (
        locName &&
        Number.isFinite(locLat) &&
        locLat >= -90 &&
        locLat <= 90 &&
        Number.isFinite(locLng) &&
        locLng >= -180 &&
        locLng <= 180
      ) {
        cleaned.push({
          id: String(loc?.id || `LOC-${Date.now()}`).trim().slice(0, 40),
          name: locName,
          lat: Number(locLat.toFixed(7)),
          lng: Number(locLng.toFixed(7)),
          radiusMeters: Number.isFinite(locRadius)
            ? Math.min(100000, Math.max(10, Math.round(locRadius)))
            : 100,
        });
      }
    }
    patch.savedGpsLocations = cleaned;
  }

  return { patch };
}

router.put('/gps', requireManager, async (req, res, next) => {
  try {
    const existing = await Settings.findOne({ key: 'default' }).lean();
    const { patch, error } = validateGpsPatch(req.body, existing);
    if (error) {
      return res.status(400).json({ error });
    }

    const updated = await Settings.findOneAndUpdate(
      { key: 'default' },
      { $set: patch },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();

    await Notification.create({
      id: `NOTIF-${Date.now().toString().slice(-6)}`,
      title: 'GPS Location Updated',
      message: `${patch.gpsLocationName} (${patch.restaurantLat}, ${patch.restaurantLng}) • Radius: ${patch.allowedRadiusMeters}m • Geofence: ${patch.gpsGeofenceEnabled ? 'ON' : 'OFF'}.`,
      type: 'table',
      time: 'Just now',
      read: false,
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.put('/', requireManager, async (req, res, next) => {
  try {
    const existing = await Settings.findOne({ key: 'default' }).lean();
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
      'gpsLocationName',
      'restaurantLat',
      'restaurantLng',
      'allowedRadiusMeters',
      'savedGpsLocations',
      'soundAlerts',
      'autoConfirmTableOrders',
    ];
    const patch = { key: 'default' };
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        patch[key] = req.body[key];
      }
    }

    if (
      req.body.restaurantLat !== undefined ||
      req.body.restaurantLng !== undefined ||
      req.body.allowedRadiusMeters !== undefined ||
      req.body.gpsGeofenceEnabled !== undefined ||
      req.body.gpsLocationName !== undefined ||
      req.body.savedGpsLocations !== undefined
    ) {
      const { patch: gpsPatch, error } = validateGpsPatch(req.body, existing);
      if (error) {
        return res.status(400).json({ error });
      }
      Object.assign(patch, gpsPatch);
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
