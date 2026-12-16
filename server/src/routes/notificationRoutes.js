import express from 'express';
import { requireManager } from '../middleware/requireManager.js';
import { Notification } from '../models/Notification.js';

const router = express.Router();

router.get('/', requireManager, async (req, res, next) => {
  try {
    const list = await Notification.find({}).sort({ _id: -1 }).limit(30).lean();
    res.json(list);
  } catch (err) {
    next(err);
  }
});

router.patch('/read-all', requireManager, async (req, res, next) => {
  try {
    await Notification.updateMany({}, { $set: { read: true } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireManager, async (req, res, next) => {
  try {
    await Notification.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
