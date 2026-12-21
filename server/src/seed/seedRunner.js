import '../config/env.js';
import { connectDB } from '../config/db.js';
import { Bill } from '../models/Bill.js';
import { Customer } from '../models/Customer.js';
import { Manager } from '../models/Manager.js';
import { MenuItem } from '../models/MenuItem.js';
import { Notification } from '../models/Notification.js';
import { Order } from '../models/Order.js';
import { Payment } from '../models/Payment.js';
import { Settings } from '../models/Settings.js';
import { Table } from '../models/Table.js';
import { hashPassword } from '../utils/auth.js';
import { getEnvGpsConfig } from '../utils/geo.js';
import { buildSeedPayload } from './initialData.js';

const DEFAULT_MANAGER = {
  id: 'MGR-01',
  name: 'yaswanth',
  username: 'yaswanth',
  email: 'yaswanth@aurumbistro.com',
  passwordHash: hashPassword('yaswanth@123'),
  role: 'Manager',
};

export async function resetAndSeedDatabase() {
  const payload = buildSeedPayload();

  await Promise.all([
    Table.deleteMany({}),
    MenuItem.deleteMany({}),
    Order.deleteMany({}),
    Bill.deleteMany({}),
    Customer.deleteMany({}),
    Notification.deleteMany({}),
    Payment.deleteMany({}),
    Settings.deleteMany({}),
    Manager.deleteMany({}),
  ]);

  const gpsConfig = getEnvGpsConfig();
  const inserts = [
    Table.insertMany(payload.tables),
    MenuItem.insertMany(payload.menuItems),
    Settings.create({ ...payload.settings, ...gpsConfig }),
    Manager.create(DEFAULT_MANAGER),
  ];

  if (payload.orders.length > 0) inserts.push(Order.insertMany(payload.orders));
  if (payload.bills.length > 0) inserts.push(Bill.insertMany(payload.bills));
  if (payload.customers.length > 0) inserts.push(Customer.insertMany(payload.customers));
  if (payload.notifications.length > 0) inserts.push(Notification.insertMany(payload.notifications));

  await Promise.all(inserts);

  return payload;
}

export async function ensureSeeded() {
  const [tableCount, menuCount, managerCount] = await Promise.all([
    Table.countDocuments(),
    MenuItem.countDocuments(),
    Manager.countDocuments(),
  ]);

  if (tableCount === 0 || menuCount === 0) {
    console.log('Empty MongoDB detected — seeding clean Aurum Bistro data...');
    await resetAndSeedDatabase();
    console.log('Clean MongoDB seed complete (20 available tables, 20 menu items, 0 customers, 0 orders).');
  } else {
    if (managerCount === 0) {
      await Manager.create(DEFAULT_MANAGER);
      console.log('Default Manager account seeded in MongoDB.');
    }
    // Initialize MongoDB GPS geofence settings from .env / defaults only if not yet configured
    const existingSettings = await Settings.findOne({ key: 'default' }).lean();
    if (
      !existingSettings ||
      !Number.isFinite(Number(existingSettings.restaurantLat)) ||
      !Number.isFinite(Number(existingSettings.restaurantLng))
    ) {
      const gpsConfig = getEnvGpsConfig();
      await Settings.updateOne(
        { key: 'default' },
        { $set: gpsConfig },
        { upsert: true, setDefaultsOnInsert: true }
      );
    }
    // Migrate legacy placeholder merchant details if still present
    await Settings.updateOne(
      {
        key: 'default',
        $or: [
          { upiId: 'aurumbistro@okaxis' },
          { address: '42 Horizon Boulevard, Indiranagar, Bengaluru 560038' },
        ],
      },
      {
        $set: {
          merchantName: 'AAKULA YASWANTH',
          upiId: '7680820549@ybl',
          phone: '8886123253',
          address: 'Vijayawada',
        },
      }
    );
  }
}

const isCli = process.argv[1] && process.argv[1].endsWith('seedRunner.js');
if (isCli) {
  connectDB()
    .then(() => resetAndSeedDatabase())
    .then(() => {
      console.log('Database cleared and re-seeded cleanly.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
