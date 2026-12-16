import express from 'express';
import { requireManager } from '../middleware/requireManager.js';
import { Customer } from '../models/Customer.js';

const router = express.Router();

router.get('/', requireManager, async (req, res, next) => {
  try {
    const customers = await Customer.find({}).sort({ totalSpent: -1 }).lean();
    res.json(customers);
  } catch (err) {
    next(err);
  }
});

export default router;
