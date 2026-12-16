import express from 'express';
import { Manager } from '../models/Manager.js';
import { createManagerToken, hashPassword, verifyManagerToken } from '../utils/auth.js';

const router = express.Router();

router.post('/login', async (req, res, next) => {
  try {
    const { identifier = '', password = '' } = req.body;
    const cleanId = String(identifier).trim().toLowerCase();
    const cleanPass = String(password);

    if (!cleanId || !cleanPass) {
      return res.status(400).json({ error: 'Username/Email and password are required.' });
    }

    const manager = await Manager.findOne({
      $or: [{ email: cleanId }, { username: cleanId }],
    }).lean();

    if (!manager || manager.passwordHash !== hashPassword(cleanPass)) {
      return res.status(401).json({ error: 'Invalid manager credentials.' });
    }

    const token = createManagerToken({
      id: manager.id,
      username: manager.username,
      email: manager.email,
      name: manager.name,
      role: manager.role || 'Manager',
    });

    res.json({
      token,
      manager: {
        id: manager.id,
        name: manager.name,
        username: manager.username,
        email: manager.email,
        role: manager.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/verify', (req, res) => {
  const token = req.headers['x-manager-token'] || req.headers.authorization?.replace('Bearer ', '');
  const decoded = verifyManagerToken(token);
  if (!decoded) {
    return res.status(401).json({ valid: false });
  }
  return res.json({ valid: true, manager: decoded });
});

export default router;
