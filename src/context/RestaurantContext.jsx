import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  FOOD_CATEGORIES,
  INITIAL_BILLS,
  INITIAL_CUSTOMERS,
  INITIAL_MENU_ITEMS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_SETTINGS,
  INITIAL_TABLES,
} from '../data/demoData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useSessionStorage } from '../hooks/useSessionStorage';
import { apiClient } from '../utils/apiClient';
import { calculateBillBreakdown } from '../utils/formatters';
import { clearAllRestaurantStorage, loadFromStorage } from '../utils/storage';
import {
  formatRadiusDisplay,
  getCurrentCustomerPosition,
  getFrontendEnvGpsConfig,
  haversineDistanceMeters,
} from '../utils/geoHelpers';
import { generateUniqueTableDigits } from '../utils/tableCodeHelpers';

const RestaurantContext = createContext(null);

function isOperationsRoute() {
  if (typeof window === 'undefined') return false;
  return /^\/manager/.test(window.location.pathname);
}

export function RestaurantProvider({ children }) {
  const [tables, setTables] = useLocalStorage('tables', INITIAL_TABLES);
  const [menuItems, setMenuItems] = useLocalStorage('menu_items', INITIAL_MENU_ITEMS);
  const [orders, setOrders] = useLocalStorage('orders', INITIAL_ORDERS);
  const [bills, setBills] = useLocalStorage('bills', INITIAL_BILLS);
  const [payments, setPayments] = useLocalStorage('payments', []);
  const [customers, setCustomers] = useLocalStorage('customers', INITIAL_CUSTOMERS);
  const [settings, setSettings] = useLocalStorage('settings', INITIAL_SETTINGS);
  const [notifications, setNotifications] = useLocalStorage('notifications', INITIAL_NOTIFICATIONS);
  const [cart, setCart] = useSessionStorage('cart', []);
  const [selectedTableId, setSelectedTableId] = useSessionStorage('selected_table', 'T01');
  const [bookedTableId, setBookedTableId] = useSessionStorage('booked_table_id', null);
  const [guestSessionId] = useSessionStorage(
    'guest_session_id',
    `GUEST-${Math.random().toString(36).slice(2, 10)}`
  );
  const [customerProfile, setCustomerProfile] = useSessionStorage('customer_profile', null);
  const [managerSession, setManagerSession] = useLocalStorage('manager_session', null);
  const [lastOrderId, setLastOrderId] = useSessionStorage('last_order_id', null);
  const [backendConnected, setBackendConnected] = useState(false);

  const isManagerAuthenticated = Boolean(managerSession?.token);

  const pushLocalNotification = useCallback(
    ({ title, message, type = 'order' }) => {
      const next = {
        id: `NOTIF-${Date.now().toString().slice(-5)}`,
        title,
        message,
        type,
        time: 'Just now',
        read: false,
      };
      setNotifications((prev) => [next, ...prev].slice(0, 25));
    },
    [setNotifications]
  );

  const refreshFromServer = useCallback(
    async (forceCodes) => {
      try {
        const includeCodes =
          typeof forceCodes === 'boolean'
            ? forceCodes && isManagerAuthenticated
            : isOperationsRoute() && isManagerAuthenticated;
        const data = await apiClient.get(
          `/admin/bootstrap?includeCodes=${includeCodes ? 'true' : 'false'}`
        );
        if (Array.isArray(data.tables) && data.tables.length > 0) {
          setTables(data.tables);
          if (bookedTableId) {
            const currentBooked = data.tables.find((t) => t.id === bookedTableId);
            if (
              currentBooked &&
              (currentBooked.status === 'Available' || currentBooked.status === 'Cleaning')
            ) {
              setBookedTableId(null);
              setCustomerProfile(null);
              setCart([]);
            }
          }
        }
        if (Array.isArray(data.menuItems) && data.menuItems.length > 0) setMenuItems(data.menuItems);
        if (Array.isArray(data.orders)) setOrders(data.orders);
        if (isManagerAuthenticated) {
          if (Array.isArray(data.bills)) setBills(data.bills);
          if (Array.isArray(data.payments)) setPayments(data.payments);
          if (Array.isArray(data.customers)) setCustomers(data.customers);
          if (Array.isArray(data.notifications)) setNotifications(data.notifications);
        }
        if (data.settings && data.settings.restaurantName) setSettings(data.settings);
        setBackendConnected(true);
        return true;
      } catch {
        setBackendConnected(false);
        return false;
      }
    },
    [
      bookedTableId,
      isManagerAuthenticated,
      setBills,
      setBookedTableId,
      setCart,
      setCustomerProfile,
      setCustomers,
      setMenuItems,
      setNotifications,
      setOrders,
      setPayments,
      setSettings,
      setTables,
    ]
  );

  const loginManager = useCallback(
    async (identifier, password) => {
      const cleanId = String(identifier || '').trim().toLowerCase();
      const cleanPass = String(password || '');

      try {
        const data = await apiClient.post('/manager/login', {
          identifier: cleanId,
          password: cleanPass,
        });
        const session = { token: data.token, ...data.manager };
        setManagerSession(session);
        // Ensure localStorage has the token immediately before bootstrap call
        window.localStorage.setItem('aurum_bistro_v2_manager_session', JSON.stringify(session));
        await refreshFromServer(true);
        return { success: true, manager: data.manager };
      } catch (err) {
        // If API returned 400/401, return server error directly
        if (err.status && err.status >= 400 && err.status < 500) {
          return { success: false, error: err.message };
        }
        // Offline local fallback credentials
        if (
          (cleanId === 'yaswanth' || cleanId === 'yaswanth@aurumbistro.com') &&
          cleanPass === 'yaswanth@123'
        ) {
          const fallbackSession = {
            token: 'local-manager-token',
            id: 'MGR-01',
            name: 'yaswanth',
            username: 'yaswanth',
            email: 'yaswanth@aurumbistro.com',
            role: 'Manager',
          };
          setManagerSession(fallbackSession);
          return { success: true, manager: fallbackSession };
        }
        return { success: false, error: 'Invalid manager credentials.' };
      }
    },
    [refreshFromServer, setManagerSession]
  );

  const logoutManager = useCallback(() => {
    setManagerSession(null);
  }, [setManagerSession]);

  useEffect(() => {
    if (managerSession?.username === 'manager') {
      setManagerSession(null);
    }
  }, [managerSession?.username, setManagerSession]);

  useEffect(() => {
    const envGps = getFrontendEnvGpsConfig();
    const currentLat = Number(settings?.restaurantLat);
    const currentLng = Number(settings?.restaurantLng);
    const currentRadius = Number(settings?.allowedRadiusMeters);
    const isStaleCoords =
      (currentLat !== envGps.restaurantLat || currentLng !== envGps.restaurantLng) &&
      ((currentLat === 12.971599 && currentLng === 77.641235) ||
        (currentLat === 16.4941 && currentLng === 80.4982) ||
        (currentLat === 16.54892 && currentLng === 80.6496) ||
        (currentLat === 16.5062 && currentLng === 80.648));
    const isStaleRadius =
      currentRadius !== envGps.allowedRadiusMeters &&
      ([50, 100, 700, 20000, 30000].includes(currentRadius) || currentRadius > 1000000);

    if (isStaleCoords || isStaleRadius) {
      setSettings((prev) => ({
        ...prev,
        restaurantLat: envGps.restaurantLat,
        restaurantLng: envGps.restaurantLng,
        allowedRadiusMeters: envGps.allowedRadiusMeters,
        gpsGeofenceEnabled: envGps.gpsGeofenceEnabled,
      }));
    }
  }, [settings?.restaurantLat, settings?.restaurantLng, settings?.allowedRadiusMeters, setSettings]);

  useEffect(() => {
    if (
      settings?.upiId === 'aurumbistro@okaxis' ||
      settings?.address === '42 Horizon Boulevard, Indiranagar, Bengaluru 560038'
    ) {
      setSettings((prev) => ({
        ...prev,
        merchantName: 'AAKULA YASWANTH',
        upiId: '8886123253@ybl',
        phone: '8886123253',
        address: 'Vijayawada',
      }));
    }
  }, [settings?.upiId, settings?.address, setSettings]);

  useEffect(() => {
    refreshFromServer();
    const timer = setInterval(() => {
      refreshFromServer();
    }, 6000);

    const handleStorageSync = (e) => {
      if (!e.key || !e.key.startsWith('aurum_bistro_v2_') || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue);
        if (e.key.endsWith('_tables')) setTables(parsed);
        if (e.key.endsWith('_orders')) setOrders(parsed);
        if (e.key.endsWith('_bills')) setBills(parsed);
        if (e.key.endsWith('_notifications')) setNotifications(parsed);
      } catch {
        // Ignore malformed storage values
      }
    };
    window.addEventListener('storage', handleStorageSync);

    return () => {
      clearInterval(timer);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, [refreshFromServer, setBills, setNotifications, setOrders, setTables]);

  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (backendConnected) {
      await apiClient.patch('/notifications/read-all', {}).catch(() => {});
    }
  }, [backendConnected, setNotifications]);

  const dismissNotification = useCallback(
    async (id) => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      if (backendConnected) {
        await apiClient.del(`/notifications/${encodeURIComponent(id)}`).catch(() => {});
      }
    },
    [backendConnected, setNotifications]
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  const updateTableStatus = useCallback(
    async (tableId, status) => {
      if (backendConnected) {
        try {
          await apiClient.patch(`/tables/${encodeURIComponent(tableId)}/status`, { status });
          if (bookedTableId === tableId && (status === 'Available' || status === 'Cleaning')) {
            setBookedTableId(null);
            setCustomerProfile(null);
            setCart([]);
          }
          await refreshFromServer(true);
          return;
        } catch (err) {
          console.warn('API updateTableStatus failed, falling back locally:', err);
        }
      }

      let rotatedCode = null;
      setTables((prev) => {
        const target = prev.find((t) => t.id === tableId);
        const shouldRotate =
          target &&
          target.status !== status &&
          (status === 'Available' || (target.status === 'Occupied' && status === 'Cleaning'));
        rotatedCode = shouldRotate ? generateUniqueTableDigits(prev, tableId) : null;

        return prev.map((t) => {
          if (t.id !== tableId) return t;
          return {
            ...t,
            status,
            bookingCode: rotatedCode || t.bookingCode,
            pin: rotatedCode || t.pin,
            activeSessionToken:
              status === 'Available' || status === 'Cleaning' ? null : t.activeSessionToken,
            currentGuests: status === 'Occupied' ? Math.max(t.currentGuests || 2, 2) : 0,
            lastUpdated: 'Just now',
          };
        });
      });

      if (bookedTableId === tableId && (status === 'Available' || status === 'Cleaning')) {
        setBookedTableId(null);
        setCustomerProfile(null);
        setCart([]);
      }

      pushLocalNotification({
        title: rotatedCode
          ? `Table ${tableId} Cleared • New Code Generated`
          : `Table ${tableId} Updated`,
        message: rotatedCode
          ? `Previous guest left. ${tableId} is now ${status} with a fresh private code.`
          : `Table status changed to ${status}.`,
        type: 'table',
      });
    },
    [backendConnected, bookedTableId, pushLocalNotification, refreshFromServer, setBookedTableId, setTables]
  );

  const vacateTableAndRotateCode = useCallback(
    async (tableId) => {
      if (backendConnected) {
        try {
          const data = await apiClient.post(`/tables/${encodeURIComponent(tableId)}/vacate`, {});
          if (bookedTableId === tableId) {
            setBookedTableId(null);
            setCustomerProfile(null);
            setCart([]);
          }
          await refreshFromServer();
          return data.rotatedCode;
        } catch (err) {
          console.warn('API vacateTable failed, falling back locally:', err);
        }
      }

      let nextCode = '';
      setTables((prev) => {
        nextCode = generateUniqueTableDigits(prev, tableId);
        return prev.map((t) =>
          t.id === tableId
            ? {
                ...t,
                status: 'Available',
                bookingCode: nextCode,
                pin: nextCode,
                activeSessionToken: null,
                currentGuests: 0,
                lastUpdated: 'Just now',
              }
            : t
        );
      });

      if (bookedTableId === tableId) {
        setBookedTableId(null);
        setCustomerProfile(null);
        setCart([]);
      }

      pushLocalNotification({
        title: `Guest Left ${tableId} • New Code ${nextCode}`,
        message: `${tableId} is now Available with a newly generated 4-digit code for the next guest.`,
        type: 'table',
      });

      return nextCode;
    },
    [backendConnected, bookedTableId, pushLocalNotification, refreshFromServer, setBookedTableId, setTables]
  );

  const updateTableDetails = useCallback(
    (tableId, updates) => {
      setTables((prev) =>
        prev.map((t) => (t.id === tableId ? { ...t, ...updates, lastUpdated: 'Just now' } : t))
      );
    },
    [setTables]
  );

  const regenerateTableCode = useCallback(
    async (tableId) => {
      if (backendConnected) {
        try {
          const data = await apiClient.post(`/tables/${encodeURIComponent(tableId)}/rotate-code`, {});
          await refreshFromServer(true);
          return data.bookingCode;
        } catch (err) {
          console.warn('API rotateCode failed, falling back locally:', err);
        }
      }

      let nextDigits = '';
      setTables((prev) => {
        nextDigits = generateUniqueTableDigits(prev, tableId);
        return prev.map((t) =>
          t.id === tableId
            ? { ...t, bookingCode: nextDigits, pin: nextDigits, lastUpdated: 'Just now' }
            : t
        );
      });
      pushLocalNotification({
        title: `Table ${tableId} Digits Rotated`,
        message: `New unique booking code generated for ${tableId}.`,
        type: 'table',
      });
      return nextDigits;
    },
    [backendConnected, pushLocalNotification, refreshFromServer, setTables]
  );

  const scanTableQr = useCallback(
    async (qrInput, guestCount = 2) => {
      const payload =
        typeof qrInput === 'object' && qrInput !== null
          ? qrInput
          : { tableId: qrInput };
      const cleanId = String(payload.tableId || '').trim().toUpperCase();

      if (!cleanId) {
        return { success: false, error: 'Invalid table QR code.' };
      }

      // Check live settings for GPS geofence requirement
      let liveSettings = settings;
      try {
        const fetchedSettings = await apiClient.get('/settings');
        if (fetchedSettings && typeof fetchedSettings.gpsGeofenceEnabled !== 'undefined') {
          liveSettings = fetchedSettings;
          setSettings(fetchedSettings);
        }
      } catch {
        // Use local settings if backend unreachable
      }

      let coords =
        payload.lat !== undefined && payload.lng !== undefined
          ? { lat: Number(payload.lat), lng: Number(payload.lng) }
          : null;

      if (liveSettings.gpsGeofenceEnabled !== false && !coords) {
        try {
          coords = await getCurrentCustomerPosition();
        } catch (geoErr) {
          return {
            success: false,
            gpsBlocked: true,
            error: geoErr.message,
          };
        }
      }

      // Always verify with the MongoDB API directly when reachable
      try {
        const data = await apiClient.post('/tables/scan-qr', {
          tableId: cleanId,
          lat: coords?.lat,
          lng: coords?.lng,
          guestCount,
          guestSessionId,
        });
        setSelectedTableId(data.table.id);
        setBookedTableId(data.table.id);
        await refreshFromServer(false);
        return { success: true, table: data.table };
      } catch (err) {
        if (err.status && err.status >= 400 && err.status < 500) {
          if (bookedTableId === cleanId) {
            setBookedTableId(null);
          }
          return {
            success: false,
            error: err.message,
            alreadyBooked: err.status === 409,
            gpsBlocked: err.status === 403,
          };
        }
      }

      if (import.meta.env.PROD) {
        return {
          success: false,
          error: 'Unable to reach restaurant server to verify table QR and GPS location. Please retry.',
        };
      }

      // Offline localStorage fallback (dev only): check GPS geofence first
      if (liveSettings.gpsGeofenceEnabled !== false) {
        if (!coords || Number.isNaN(coords.lat) || Number.isNaN(coords.lng)) {
          return {
            success: false,
            gpsBlocked: true,
            error: 'Location permission is required to verify you are inside the restaurant.',
          };
        }
        const envGps = getFrontendEnvGpsConfig();
        const maxMeters = Number(liveSettings.allowedRadiusMeters ?? envGps.allowedRadiusMeters);
        const distanceMeters = Math.round(
          haversineDistanceMeters(
            coords.lat,
            coords.lng,
            Number(liveSettings.restaurantLat ?? envGps.restaurantLat),
            Number(liveSettings.restaurantLng ?? envGps.restaurantLng)
          )
        );
        if (distanceMeters > maxMeters) {
          return {
            success: false,
            gpsBlocked: true,
            error: `You are ${distanceMeters.toLocaleString()}m away from the restaurant (allowed within ${maxMeters.toLocaleString()}m (${formatRadiusDisplay(maxMeters)})). QR ordering only works inside the restaurant.`,
          };
        }
      }

      // Offline localStorage fallback: check table availability
      const latestTables = loadFromStorage('tables', tables);
      const matched = latestTables.find((t) => t.id.toUpperCase() === cleanId);
      if (!matched) {
        return { success: false, error: `Table ${cleanId} was not found.` };
      }

      if (matched.status === 'Cleaning') {
        return {
          success: false,
          alreadyBooked: true,
          error: `${matched.name} (${matched.id}) is currently being cleaned. Please book another table.`,
        };
      }

      if (
        (matched.status === 'Occupied' || matched.status === 'Reserved') &&
        matched.activeSessionToken !== guestSessionId
      ) {
        if (bookedTableId === cleanId) {
          setBookedTableId(null);
        }
        return {
          success: false,
          alreadyBooked: true,
          error: `${matched.name} (${matched.id}) is already booked by another customer. Please book another table.`,
        };
      }

      setSelectedTableId(matched.id);
      setBookedTableId(matched.id);
      if (matched.status !== 'Occupied') {
        const updatedTables = latestTables.map((t) =>
          t.id === matched.id
            ? {
                ...t,
                status: 'Occupied',
                activeSessionToken: guestSessionId,
                currentGuests: Number(guestCount) || Math.max(t.currentGuests || 2, 2),
                lastUpdated: 'Just now',
              }
            : t
        );
        setTables(updatedTables);
        pushLocalNotification({
          title: `${matched.name} QR Scanned & Booked`,
          message: `Guest inside restaurant scanned ${matched.name} (${matched.zone}) QR code.`,
          type: 'table',
        });
      }

      return { success: true, table: matched };
    },
    [
      bookedTableId,
      guestSessionId,
      pushLocalNotification,
      refreshFromServer,
      setBookedTableId,
      setSelectedTableId,
      setSettings,
      setTables,
      settings,
      tables,
    ]
  );

  const bookTableByDigits = useCallback(
    async (digits, guestCount = 2) => {
      const cleaned = String(digits || '').trim();
      if (backendConnected) {
        try {
          const data = await apiClient.post('/tables/book-by-code', {
            code: cleaned,
            guestCount,
            currentTableId: bookedTableId,
          });
          setSelectedTableId(data.table.id);
          setBookedTableId(data.table.id);
          await refreshFromServer(false);
          return { success: true, table: data.table };
        } catch (err) {
          if (err.status && err.status >= 400 && err.status < 500) {
            return { success: false, error: err.message };
          }
        }
      }

      const matched = tables.find((t) => String(t.bookingCode || t.pin) === cleaned);
      if (!matched) {
        return {
          success: false,
          error: 'Invalid table code. Please ask the Admin for a valid 4-digit table code.',
        };
      }

      if (matched.id !== bookedTableId && matched.status === 'Occupied') {
        return {
          success: false,
          error: `${matched.name} is currently occupied. Please ask the Admin for an available table code.`,
        };
      }

      if (matched.id !== bookedTableId && matched.status === 'Cleaning') {
        return {
          success: false,
          error: `${matched.name} is being cleaned. Please ask the Admin for an available table code.`,
        };
      }

      setSelectedTableId(matched.id);
      setBookedTableId(matched.id);
      setTables((prev) =>
        prev.map((t) =>
          t.id === matched.id
            ? {
                ...t,
                status: 'Occupied',
                currentGuests: Number(guestCount) || Math.max(t.currentGuests || 2, 2),
                lastUpdated: 'Just now',
              }
            : t
        )
      );

      pushLocalNotification({
        title: `${matched.name} Booked by Guest`,
        message: `Guest checked into ${matched.name} (${matched.zone}) with admin-provided code.`,
        type: 'table',
      });

      return { success: true, table: matched };
    },
    [
      backendConnected,
      bookedTableId,
      pushLocalNotification,
      refreshFromServer,
      setBookedTableId,
      setSelectedTableId,
      setTables,
      tables,
    ]
  );

  const addTable = useCallback(
    async (newTable) => {
      if (backendConnected) {
        try {
          await apiClient.post('/tables', newTable);
          await refreshFromServer(true);
          return;
        } catch (err) {
          console.warn('API addTable failed, falling back locally:', err);
        }
      }

      setTables((prev) => {
        const digits =
          newTable.bookingCode && !prev.some((t) => t.bookingCode === newTable.bookingCode)
            ? newTable.bookingCode
            : generateUniqueTableDigits(prev);
        return [...prev, { ...newTable, bookingCode: digits, pin: digits }];
      });
      pushLocalNotification({
        title: 'New Table Added',
        message: `${newTable.name} (${newTable.zone}) added with unique booking digits.`,
        type: 'table',
      });
    },
    [backendConnected, pushLocalNotification, refreshFromServer, setTables]
  );

  const addToCart = useCallback(
    (item, qty = 1) => {
      setCart((prev) => {
        const existing = prev.find((c) => c.id === item.id);
        if (existing) {
          return prev.map((c) => (c.id === item.id ? { ...c, quantity: c.quantity + qty } : c));
        }
        return [
          ...prev,
          {
            id: item.id,
            name: item.name,
            price: item.price,
            image: item.image,
            category: item.category,
            isVeg: item.isVeg,
            quantity: qty,
          },
        ];
      });
    },
    [setCart]
  );

  const removeFromCart = useCallback(
    (itemId) => {
      setCart((prev) => prev.filter((item) => item.id !== itemId));
    },
    [setCart]
  );

  const updateCartQty = useCallback(
    (itemId, delta) => {
      setCart((prev) =>
        prev
          .map((item) => (item.id === itemId ? { ...item, quantity: item.quantity + delta } : item))
          .filter((item) => item.quantity > 0)
      );
    },
    [setCart]
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, [setCart]);

  const cartTotals = useMemo(
    () => calculateBillBreakdown(cart, settings.taxRate, settings.serviceChargeRate),
    [cart, settings.taxRate, settings.serviceChargeRate]
  );

  const cartCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);

  const createOrder = useCallback(
    async ({ customerName, customerPhone, tableId, notes = '', paymentMethod = 'UPI' }) => {
      const targetTableId = tableId || bookedTableId || selectedTableId || 'T01';
      const resolvedName = (customerName || customerProfile?.name || '').trim();
      const resolvedPhone = (customerPhone ?? customerProfile?.phone ?? '').trim();
      const orderItems = cart.map((c) => ({
        id: c.id,
        name: c.name,
        price: c.price,
        quantity: c.quantity,
      }));

      setCustomerProfile({
        name: resolvedName,
        phone: resolvedPhone,
        tableId: targetTableId,
      });

      if (backendConnected) {
        try {
          const data = await apiClient.post('/orders', {
            customerName: resolvedName,
            customerPhone: resolvedPhone,
            tableId: targetTableId,
            notes,
            paymentMethod,
            items: orderItems,
          });
          setLastOrderId(data.order.id);
          setBookedTableId(targetTableId);
          setCart([]);
          await refreshFromServer(false);
          return data;
        } catch (err) {
          if (err.status && err.status >= 400 && err.status < 500) {
            throw err;
          }
          console.warn('API createOrder failed, falling back locally:', err);
        }
      }

      const breakdown = calculateBillBreakdown(
        orderItems,
        settings.taxRate,
        settings.serviceChargeRate
      );
      const nextNum = 1001 + orders.length;
      const orderId = `ORD-${nextNum}`;
      const billId = `INV-2026-${String(bills.length + 1).padStart(3, '0')}`;
      const nowIso = new Date().toISOString();

      const newOrder = {
        id: orderId,
        tableId: targetTableId,
        customerName: resolvedName,
        customerPhone: resolvedPhone,
        status: settings.autoConfirmTableOrders ? 'Confirmed' : 'Pending',
        paymentStatus: 'Pending',
        paymentMethod,
        createdAt: nowIso,
        notes: notes.trim(),
        items: orderItems,
        ...breakdown,
      };

      const newBill = {
        id: billId,
        orderId,
        tableId: targetTableId,
        customerName: resolvedName,
        items: orderItems,
        ...breakdown,
        paymentStatus: 'Pending',
        paymentMethod,
        issuedAt: nowIso,
        transactionRef: null,
      };

      setOrders((prev) => [newOrder, ...prev]);
      setBills((prev) => [newBill, ...prev]);
      setLastOrderId(orderId);
      setBookedTableId(targetTableId);
      setTables((prev) =>
        prev.map((t) =>
          t.id === targetTableId
            ? {
                ...t,
                status: 'Occupied',
                currentGuests: Math.max(t.currentGuests || 2, 2),
                lastUpdated: 'Just now',
              }
            : t
        )
      );

      setCustomers((prev) => {
        const existing = prev.find(
          (c) =>
            (resolvedPhone && c.phone === resolvedPhone) ||
            c.name.toLowerCase() === resolvedName.toLowerCase()
        );
        if (existing) {
          return prev.map((c) =>
            c.id === existing.id
              ? { ...c, visits: c.visits + 1, totalSpent: c.totalSpent + breakdown.total }
              : c
          );
        }
        return [
          {
            id: `CUST-${String(prev.length + 1).padStart(2, '0')}`,
            name: resolvedName,
            phone: resolvedPhone || '+91 98000 00000',
            visits: 1,
            totalSpent: breakdown.total,
            favoriteDish: orderItems[0]?.name || 'Chef Special',
            tier: 'Member',
          },
          ...prev,
        ];
      });

      pushLocalNotification({
        title: `New Table Order ${orderId}`,
        message: `${targetTableId} • ${resolvedName} ordered ${orderItems.length} item(s) worth ₹${breakdown.total}.`,
        type: 'order',
      });

      setCart([]);
      return { order: newOrder, bill: newBill };
    },
    [
      backendConnected,
      bills.length,
      bookedTableId,
      cart,
      orders.length,
      pushLocalNotification,
      refreshFromServer,
      selectedTableId,
      setBills,
      setBookedTableId,
      setCart,
      setCustomers,
      setLastOrderId,
      setOrders,
      setTables,
      settings.autoConfirmTableOrders,
      settings.serviceChargeRate,
      settings.taxRate,
    ]
  );

  const sendOrderToKitchen = useCallback(
    async (orderId) => {
      if (backendConnected) {
        try {
          await apiClient.post(`/orders/${encodeURIComponent(orderId)}/send-to-kitchen`, {});
          await refreshFromServer(true);
          return;
        } catch (err) {
          console.warn('API sendOrderToKitchen failed, falling back locally:', err);
        }
      }

      const nowIso = new Date().toISOString();
      let targetOrder = null;
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id === orderId) {
            targetOrder = o;
            return { ...o, status: 'Preparing', sentToKitchen: true, sentToKitchenAt: nowIso };
          }
          return o;
        })
      );

      if (targetOrder) {
        const dishList = targetOrder.items.map((i) => `${i.quantity}x ${i.name}`).join(', ');
        pushLocalNotification({
          title: `Sent to Kitchen: ${targetOrder.id} (${targetOrder.tableId})`,
          message: `Manager dispatched ${targetOrder.tableId} items to kitchen: ${dishList}.`,
          type: 'kitchen',
        });
      }
    },
    [backendConnected, pushLocalNotification, refreshFromServer, setOrders]
  );

  const updateOrderStatus = useCallback(
    async (orderId, status) => {
      if (backendConnected) {
        try {
          await apiClient.patch(`/orders/${encodeURIComponent(orderId)}/status`, { status });
          await refreshFromServer(true);
          return;
        } catch (err) {
          console.warn('API updateOrderStatus failed, falling back locally:', err);
        }
      }

      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
      pushLocalNotification({
        title: `Order ${orderId} → ${status}`,
        message: `Kitchen & floor status updated to ${status}.`,
        type: 'kitchen',
      });
    },
    [backendConnected, pushLocalNotification, refreshFromServer, setOrders]
  );

  const fetchPaymentSettings = useCallback(async () => {
    try {
      return await apiClient.get('/settings/payment');
    } catch {
      return {
        merchantName: settings.merchantName || 'AAKULA YASWANTH',
        merchantUpiId: settings.upiId || '8886123253@ybl',
        upiEnabled: settings.upiEnabled !== false,
        cashEnabled: settings.cashEnabled !== false,
        currencySymbol: settings.currencySymbol || '₹',
        taxRate: Number(settings.taxRate ?? 5),
        serviceChargeRate: Number(settings.serviceChargeRate ?? 5),
        restaurantName: settings.restaurantName,
      };
    }
  }, [settings]);

  const updatePaymentSettings = useCallback(
    async (payload) => {
      const data = await apiClient.put('/settings/payment', payload);
      if (data?.settings) {
        setSettings(data.settings);
      } else {
        setSettings((prev) => ({
          ...prev,
          merchantName: data.merchantName,
          upiId: data.merchantUpiId,
          upiEnabled: data.upiEnabled,
          cashEnabled: data.cashEnabled,
        }));
      }
      await refreshFromServer(true);
      return data;
    },
    [refreshFromServer, setSettings]
  );

  const initiatePayment = useCallback(
    async ({ orderId, paymentMethod = 'UPI' }) => {
      const data = await apiClient.post('/payments/initiate', {
        orderId,
        paymentMethod,
        tableSessionId: guestSessionId,
      });
      await refreshFromServer();
      return data;
    },
    [guestSessionId, refreshFromServer]
  );

  const submitPaymentReference = useCallback(
    async ({ paymentId, transactionId }) => {
      const data = await apiClient.post('/payments/submit-reference', {
        paymentId,
        transactionId,
      });
      await refreshFromServer();
      return data;
    },
    [refreshFromServer]
  );

  const fetchPaymentStatus = useCallback(async (paymentId) => {
    return apiClient.get(`/payments/status/${encodeURIComponent(paymentId)}`);
  }, []);

  const fetchPaymentByOrder = useCallback(async (orderId) => {
    return apiClient.get(`/payments/by-order/${encodeURIComponent(orderId)}`);
  }, []);

  const fetchAdminPayments = useCallback(async (status = 'ALL') => {
    const query = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
    return apiClient.get(`/admin/payments${query}`);
  }, []);

  const verifyPayment = useCallback(
    async (paymentId, note = '') => {
      const data = await apiClient.patch(`/admin/payments/${encodeURIComponent(paymentId)}/verify`, {
        note,
      });
      await refreshFromServer(true);
      return data;
    },
    [refreshFromServer]
  );

  const rejectPayment = useCallback(
    async (paymentId, reason = '') => {
      const data = await apiClient.patch(`/admin/payments/${encodeURIComponent(paymentId)}/reject`, {
        reason,
      });
      await refreshFromServer(true);
      return data;
    },
    [refreshFromServer]
  );

  const addMenuItem = useCallback(
    async (item) => {
      if (backendConnected) {
        try {
          await apiClient.post('/menu', item);
          await refreshFromServer();
          return;
        } catch (err) {
          console.warn('API addMenuItem failed, falling back locally:', err);
        }
      }
      setMenuItems((prev) => [
        { ...item, id: `MENU-${String(prev.length + 1).padStart(2, '0')}` },
        ...prev,
      ]);
    },
    [backendConnected, refreshFromServer, setMenuItems]
  );

  const updateSettings = useCallback(
    async (partial) => {
      if (backendConnected) {
        try {
          const updated = await apiClient.put('/settings', partial);
          setSettings(updated);
          await refreshFromServer(true);
          return;
        } catch (err) {
          console.warn('API updateSettings failed, falling back locally:', err);
        }
      }
      setSettings((prev) => ({ ...prev, ...partial }));
      pushLocalNotification({
        title: 'System Settings Updated',
        message: 'Restaurant configuration saved to browser storage.',
        type: 'table',
      });
    },
    [backendConnected, pushLocalNotification, refreshFromServer, setSettings]
  );

  const resetDemoData = useCallback(async () => {
    if (backendConnected) {
      try {
        await apiClient.post('/admin/reset-seed', {});
        setCart([]);
        setBookedTableId(null);
        await refreshFromServer(true);
        return;
      } catch (err) {
        console.warn('API reset-seed failed, falling back locally:', err);
      }
    }

    clearAllRestaurantStorage();
    setTables(INITIAL_TABLES);
    setMenuItems(INITIAL_MENU_ITEMS);
    setOrders(INITIAL_ORDERS);
    setBills(INITIAL_BILLS);
    setPayments([]);
    setCustomers(INITIAL_CUSTOMERS);
    setSettings(INITIAL_SETTINGS);
    setCart([]);
    setSelectedTableId('T01');
    setBookedTableId(null);
    setCustomerProfile(null);
    setLastOrderId(null);
    setNotifications(INITIAL_NOTIFICATIONS);
  }, [
    backendConnected,
    refreshFromServer,
    setBills,
    setBookedTableId,
    setCart,
    setCustomers,
    setLastOrderId,
    setMenuItems,
    setNotifications,
    setOrders,
    setPayments,
    setSelectedTableId,
    setSettings,
    setTables,
  ]);

  const value = {
    categories: FOOD_CATEGORIES,
    tables,
    menuItems,
    orders,
    bills,
    payments,
    customers,
    settings,
    cart,
    cartTotals,
    cartCount,
    selectedTableId,
    setSelectedTableId,
    bookedTableId,
    setBookedTableId,
    customerProfile,
    setCustomerProfile,
    managerSession,
    isManagerAuthenticated,
    loginManager,
    logoutManager,
    lastOrderId,
    setLastOrderId,
    notifications,
    unreadCount,
    backendConnected,
    refreshFromServer,
    markAllRead,
    dismissNotification,
    updateTableStatus,
    vacateTableAndRotateCode,
    updateTableDetails,
    regenerateTableCode,
    scanTableQr,
    bookTableByDigits,
    addTable,
    addToCart,
    removeFromCart,
    updateCartQty,
    clearCart,
    createOrder,
    sendOrderToKitchen,
    updateOrderStatus,
    fetchPaymentSettings,
    updatePaymentSettings,
    initiatePayment,
    submitPaymentReference,
    fetchPaymentStatus,
    fetchPaymentByOrder,
    fetchAdminPayments,
    verifyPayment,
    rejectPayment,
    addMenuItem,
    updateSettings,
    resetDemoData,
  };

  return <RestaurantContext.Provider value={value}>{children}</RestaurantContext.Provider>;
}

export function useRestaurant() {
  const ctx = useContext(RestaurantContext);
  if (!ctx) {
    throw new Error('useRestaurant must be used within a RestaurantProvider');
  }
  return ctx;
}
