import mongoose from 'mongoose';
import { getEnvGpsConfig } from '../utils/geo.js';

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true },
    restaurantName: { type: String, default: 'Aurum Bistro & Sky Lounge' },
    tagline: { type: String, default: 'Fire, Truffle & Modern Indian Gastronomy' },
    address: { type: String, default: 'Vijayawada' },
    phone: { type: String, default: '8886123253' },
    gstin: { type: String, default: '29AABCA8942K1Z5' },
    taxRate: { type: Number, default: 5 },
    serviceChargeRate: { type: Number, default: 5 },
    merchantName: { type: String, default: 'AAKULA YASWANTH' },
    upiId: { type: String, default: '7680820549@ybl' },
    upiEnabled: { type: Boolean, default: true },
    cashEnabled: { type: Boolean, default: true },
    currencySymbol: { type: String, default: '₹' },
    gpsGeofenceEnabled: { type: Boolean, default: () => getEnvGpsConfig().gpsGeofenceEnabled },
    gpsLocationName: { type: String, default: 'Main Restaurant' },
    restaurantLat: { type: Number, default: () => getEnvGpsConfig().restaurantLat },
    restaurantLng: { type: Number, default: () => getEnvGpsConfig().restaurantLng },
    allowedRadiusMeters: { type: Number, default: () => getEnvGpsConfig().allowedRadiusMeters },
    savedGpsLocations: {
      type: [
        {
          id: { type: String, required: true },
          name: { type: String, required: true },
          lat: { type: Number, required: true },
          lng: { type: Number, required: true },
          radiusMeters: { type: Number, default: 100 },
        },
      ],
      default: [],
    },
    soundAlerts: { type: Boolean, default: true },
    autoConfirmTableOrders: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Settings = mongoose.model('Settings', settingsSchema);
