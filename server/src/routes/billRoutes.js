import express from 'express';
import { requireManager } from '../middleware/requireManager.js';
import { Bill } from '../models/Bill.js';

const router = express.Router();

router.get('/', requireManager, async (req, res, next) => {
  try {
    const bills = await Bill.find({}).sort({ issuedAt: -1 }).lean();
    res.json(bills);
  } catch (err) {
    next(err);
  }
});

export default router;
