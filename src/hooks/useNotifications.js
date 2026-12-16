import { useCallback } from 'react';
import { INITIAL_NOTIFICATIONS } from '../data/demoData';
import { useLocalStorage } from './useLocalStorage';

export function useNotifications() {
  const [notifications, setNotifications] = useLocalStorage('notifications', INITIAL_NOTIFICATIONS);

  const pushNotification = useCallback(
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

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, [setNotifications]);

  const dismissNotification = useCallback(
    (id) => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    },
    [setNotifications]
  );

  const resetNotifications = useCallback(() => {
    setNotifications(INITIAL_NOTIFICATIONS);
  }, [setNotifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return {
    notifications,
    unreadCount,
    pushNotification,
    markAllRead,
    dismissNotification,
    resetNotifications,
  };
}
