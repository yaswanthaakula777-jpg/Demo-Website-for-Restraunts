import {
  INITIAL_BILLS,
  INITIAL_CUSTOMERS,
  INITIAL_MENU_ITEMS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_SETTINGS,
  INITIAL_TABLES,
} from '../../../src/data/demoData.js';

export function buildSeedPayload() {
  return {
    tables: INITIAL_TABLES.map((t) => ({
      id: t.id,
      name: t.name,
      zone: t.zone,
      capacity: t.capacity,
      status: t.status,
      waiter: t.waiter,
      bookingCode: String(t.bookingCode || t.pin),
      currentGuests: t.currentGuests || 0,
      lastUpdated: t.lastUpdated || 'Just now',
    })),
    menuItems: INITIAL_MENU_ITEMS,
    orders: INITIAL_ORDERS,
    bills: INITIAL_BILLS,
    customers: INITIAL_CUSTOMERS,
    notifications: INITIAL_NOTIFICATIONS,
    settings: { key: 'default', ...INITIAL_SETTINGS },
  };
}
