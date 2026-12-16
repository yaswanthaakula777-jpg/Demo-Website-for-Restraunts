import { verifyManagerToken } from '../utils/auth.js';

const ALLOWED_STAFF_ROLES = new Set(['Manager', 'Cashier', 'Admin']);

export function requireManager(req, res, next) {
  const token =
    req.headers['x-manager-token'] ||
    req.headers.authorization?.replace('Bearer ', '');

  const manager = verifyManagerToken(token);
  const role = manager?.role || 'Manager';
  if (!manager || !ALLOWED_STAFF_ROLES.has(role)) {
    return res.status(403).json({
      error: 'Access restricted: Authorized Manager or Cashier authentication required.',
    });
  }
  req.manager = manager;
  next();
}
