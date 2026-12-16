import { Bill } from '../models/Bill.js';
import { Order } from '../models/Order.js';
import { Table } from '../models/Table.js';
import { generateUniqueTableCode } from './codeGenerator.js';

/**
 * Closes an occupied table session once at least one bill is paid,
 * zero unpaid bills remain, and all active orders are Served/Cancelled.
 * Preserves the reusable printed table QR route (/menu?table=ID).
 */
export async function tryCloseTableSessionIfSettled(tableId) {
  if (!tableId) return false;

  const [paidBills, outstandingBills, incompleteOrders, tableDoc] = await Promise.all([
    Bill.countDocuments({ tableId, paymentStatus: 'Paid' }),
    Bill.countDocuments({ tableId, paymentStatus: { $ne: 'Paid' } }),
    Order.countDocuments({
      tableId,
      status: { $nin: ['Served', 'Cancelled'] },
    }),
    Table.findOne({ id: tableId }),
  ]);

  if (!tableDoc || paidBills === 0 || outstandingBills > 0 || incompleteOrders > 0) {
    return false;
  }

  const nextCode = await generateUniqueTableCode(tableDoc.id);
  tableDoc.status = 'Available';
  tableDoc.bookingCode = nextCode;
  tableDoc.activeSessionToken = null;
  tableDoc.currentGuests = 0;
  tableDoc.lastUpdated = 'Just now';
  await tableDoc.save();
  return true;
}
