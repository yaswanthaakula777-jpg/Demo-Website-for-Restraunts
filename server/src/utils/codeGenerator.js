import { Table } from '../models/Table.js';

export async function generateUniqueTableCode(excludeTableId = null) {
  const existing = await Table.find(
    excludeTableId ? { id: { $ne: excludeTableId } } : {},
    { bookingCode: 1 }
  ).lean();
  const used = new Set(existing.map((t) => String(t.bookingCode)));

  let candidate = '';
  let attempts = 0;
  do {
    candidate = String(Math.floor(1000 + Math.random() * 9000));
    attempts += 1;
  } while (used.has(candidate) && attempts < 500);

  return candidate;
}
