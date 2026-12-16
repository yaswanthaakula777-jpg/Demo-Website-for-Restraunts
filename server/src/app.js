import './config/env.js';
import cors from 'cors';
import express from 'express';
import { connectDB } from './config/db.js';
import adminRoutes from './routes/adminRoutes.js';
import billRoutes from './routes/billRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import managerAuthRoutes from './routes/managerAuthRoutes.js';
import menuRoutes from './routes/menuRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import { adminPaymentRouter, customerPaymentRouter } from './routes/paymentRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';
import tableRoutes from './routes/tableRoutes.js';
import { ensureSeeded } from './seed/seedRunner.js';

const app = express();

let initPromise = null;

export async function ensureDatabaseReady() {
  await connectDB();
  if (!initPromise) {
    initPromise = ensureSeeded().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
}

function resolveAllowedOrigins() {
  const raw = String(process.env.CLIENT_ORIGIN || '').trim();
  const list = raw
    ? raw
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
    : [];

  if (process.env.VERCEL_URL) {
    list.push(`https://${process.env.VERCEL_URL}`);
  }
  return list;
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const allowed = resolveAllowedOrigins();
      if (allowed.length === 0 || allowed.includes('*') || allowed.includes(origin)) {
        return callback(null, true);
      }
      if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin) && process.env.VERCEL) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json());

// Ensure MongoDB connection & initial seed on every cold start (local or Vercel serverless)
app.use('/api', async (req, res, next) => {
  if (req.path === '/health') return next();
  try {
    await ensureDatabaseReady();
    return next();
  } catch (err) {
    return next(err);
  }
});

app.get('/api/health', async (req, res) => {
  try {
    await ensureDatabaseReady();
    res.json({ status: 'ok', database: 'mongodb', service: 'aurum-bistro-api' });
  } catch (err) {
    res.status(500).json({ status: 'error', error: err.message });
  }
});

app.use('/api/tables', tableRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/manager', managerAuthRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/bills', billRoutes);
app.use('/api/payments', customerPaymentRouter);
app.use('/api/customers', customerRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/admin/payments', adminPaymentRouter);
app.use('/api/admin', adminRoutes);

app.use((err, req, res, next) => {
  console.error('API Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

export default app;
