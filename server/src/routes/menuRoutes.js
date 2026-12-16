import express from 'express';
import { MenuItem } from '../models/MenuItem.js';

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const items = await MenuItem.find({}).sort({ id: 1 }).lean();
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const count = await MenuItem.countDocuments();
    const id = `MENU-${String(count + 1).padStart(2, '0')}`;
    const created = await MenuItem.create({
      ...req.body,
      id,
    });
    res.status(201).json(created.toObject());
  } catch (err) {
    next(err);
  }
});

export default router;
