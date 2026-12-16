import express from 'express';
import { requireManager } from '../middleware/requireManager.js';
import { Notification } from '../models/Notification.js';
import { Settings } from '../models/Settings.js';
import { Table } from '../models/Table.js';
import { generateUniqueTableCode } from '../utils/codeGenerator.js';
import { formatRadiusLabel, getEnvGpsConfig, haversineDistanceMeters } from '../utils/geo.js';

const router = express.Router();

// Manager-only endpoint
router.get('/admin', requireManager, async (req, res, next) => {
  try {
    const tables = await Table.find({}).sort({ id: 1 }).lean();
    res.json(tables);
  } catch (err) {
    next(err);
  }
});

// Public endpoint: strips private bookingCode and activeSessionToken
router.get('/public', async (req, res, next) => {
  try {
    const tables = await Table.find({}, { bookingCode: 0, activeSessionToken: 0 })
      .sort({ id: 1 })
      .lean();
    res.json(tables);
  } catch (err) {
    next(err);
  }
});

// Customer scans a table's QR code (/menu?table=T01) verified by inside-restaurant GPS
router.post('/scan-qr', async (req, res, next) => {
  try {
    const {
      tableId,
      lat,
      lng,
      guestCount = 2,
      guestSessionId = '',
    } = req.body;
    const cleanId = String(tableId || '').trim().toUpperCase();
    const cleanSession = String(guestSessionId || '').trim();
    if (!cleanId) {
      return res.status(400).json({ error: 'Table ID is required from QR scan.' });
    }

    const table = await Table.findOne({ id: cleanId });
    if (!table) {
      return res.status(404).json({ error: `Table ${cleanId} not found.` });
    }

    // 1. GPS Geofence Check (restrict scanning to customers physically inside the restaurant)
    const settings = await Settings.findOne({ key: 'default' }).lean();
    const envGps = getEnvGpsConfig();
    const geofenceEnabled = settings ? settings.gpsGeofenceEnabled !== false : envGps.gpsGeofenceEnabled;
    if (geofenceEnabled) {
      const userLat = Number(lat);
      const userLng = Number(lng);
      if (
        lat === undefined ||
        lng === undefined ||
        lat === null ||
        lng === null ||
        Number.isNaN(userLat) ||
        Number.isNaN(userLng)
      ) {
        return res.status(403).json({
          error:
            'Location permission is required to verify you are inside the restaurant.',
          gpsBlocked: true,
        });
      }

      const targetLat = Number(settings?.restaurantLat ?? envGps.restaurantLat);
      const targetLng = Number(settings?.restaurantLng ?? envGps.restaurantLng);
      const maxMeters = Number(settings?.allowedRadiusMeters ?? envGps.allowedRadiusMeters);
      const distanceMeters = Math.round(
        haversineDistanceMeters(userLat, userLng, targetLat, targetLng)
      );

      if (distanceMeters > maxMeters) {
        return res.status(403).json({
          error: `You are ${distanceMeters.toLocaleString()}m away from the restaurant (allowed within ${formatRadiusLabel(maxMeters)}). QR ordering only works inside the restaurant.`,
          gpsBlocked: true,
          distanceMeters,
        });
      }
    }

    if (table.status === 'Cleaning') {
      return res.status(409).json({
        error: `${table.name} (${table.id}) is currently being cleaned. Please book another available table.`,
        alreadyBooked: true,
      });
    }

    // 2. Reject if already booked by a different customer session
    if (
      (table.status === 'Occupied' || table.status === 'Reserved') &&
      table.activeSessionToken !== cleanSession
    ) {
      return res.status(409).json({
        error: `${table.name} (${table.id}) is already booked by another customer. Please book another table.`,
        alreadyBooked: true,
      });
    }

    const wasAlreadyOwnSession =
      table.status === 'Occupied' &&
      table.activeSessionToken &&
      table.activeSessionToken === cleanSession;

    if (!wasAlreadyOwnSession) {
      table.status = 'Occupied';
      table.activeSessionToken = cleanSession || `GUEST-${Date.now()}`;
      table.currentGuests = Number(guestCount) || Math.max(table.currentGuests || 2, 2);
      table.lastUpdated = 'Just now';
      await table.save();

      await Notification.create({
        id: `NOTIF-${Date.now().toString().slice(-6)}`,
        title: `${table.name} QR Scanned & Booked`,
        message: `Guest inside restaurant scanned ${table.name} (${table.zone}) QR code.`,
        type: 'table',
        time: 'Just now',
        read: false,
      });
    }

    const sanitized = table.toObject();
    delete sanitized.bookingCode;
    delete sanitized.activeSessionToken;
    res.json({ table: sanitized });
  } catch (err) {
    next(err);
  }
});

// Guest leaves or Manager vacates table -> marks Available
router.post('/:id/vacate', async (req, res, next) => {
  try {
    const table = await Table.findOne({ id: req.params.id });
    if (!table) {
      return res.status(404).json({ error: 'Table not found.' });
    }

    const nextCode = await generateUniqueTableCode(table.id);
    table.status = 'Available';
    table.bookingCode = nextCode;
    table.activeSessionToken = null;
    table.currentGuests = 0;
    table.lastUpdated = 'Just now';
    await table.save();

    await Notification.create({
      id: `NOTIF-${Date.now().toString().slice(-6)}`,
      title: `Guest Left ${table.id} • Table Available`,
      message: `${table.name} is now Available for new guests.`,
      type: 'table',
      time: 'Just now',
      read: false,
    });

    res.json({ table: table.toObject(), rotatedCode: nextCode });
  } catch (err) {
    next(err);
  }
});

// Update table status (Manager only)
router.patch('/:id/status', requireManager, async (req, res, next) => {
  try {
    const { status } = req.body;
    const table = await Table.findOne({ id: req.params.id });
    if (!table) {
      return res.status(404).json({ error: 'Table not found.' });
    }

    const shouldReset =
      table.status !== status &&
      (status === 'Available' || (table.status === 'Occupied' && status === 'Cleaning'));

    let rotatedCode = null;
    if (shouldReset) {
      rotatedCode = await generateUniqueTableCode(table.id);
      table.bookingCode = rotatedCode;
    }

    table.status = status;
    if (status === 'Available' || status === 'Cleaning') {
      table.activeSessionToken = null;
    }
    table.currentGuests = status === 'Occupied' ? Math.max(table.currentGuests || 2, 2) : 0;
    table.lastUpdated = 'Just now';
    await table.save();

    await Notification.create({
      id: `NOTIF-${Date.now().toString().slice(-6)}`,
      title: `Table ${table.id} Updated`,
      message: `Table status changed to ${status}.`,
      type: 'table',
      time: 'Just now',
      read: false,
    });

    res.json({ table: table.toObject(), rotatedCode });
  } catch (err) {
    next(err);
  }
});

// Create a new table (Manager only)
router.post('/', requireManager, async (req, res, next) => {
  try {
    const count = await Table.countDocuments();
    const num = String(count + 1).padStart(2, '0');
    const id = req.body.id || `T${num}`;
    const desiredCode = String(req.body.bookingCode || '').replace(/\D/g, '').slice(0, 6);
    const conflict = desiredCode ? await Table.findOne({ bookingCode: desiredCode }) : null;
    const bookingCode =
      desiredCode.length >= 4 && !conflict ? desiredCode : await generateUniqueTableCode();

    const created = await Table.create({
      id,
      name: req.body.name?.trim() || `Table ${num}`,
      zone: req.body.zone || 'Main Hall',
      capacity: Number(req.body.capacity) || 4,
      status: 'Available',
      waiter: req.body.waiter || 'Aarav S.',
      bookingCode,
      currentGuests: 0,
      lastUpdated: 'Just now',
    });

    await Notification.create({
      id: `NOTIF-${Date.now().toString().slice(-6)}`,
      title: 'New Table Added',
      message: `${created.name} (${created.zone}) added to floor plan.`,
      type: 'table',
      time: 'Just now',
      read: false,
    });

    res.status(201).json(created.toObject());
  } catch (err) {
    next(err);
  }
});

export default router;
