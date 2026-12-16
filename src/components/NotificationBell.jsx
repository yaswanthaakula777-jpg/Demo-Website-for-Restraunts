import React, { useState } from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';

export function NotificationBell() {
  const { notifications, unreadCount, markAllRead, dismissNotification } = useRestaurant();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-cream-100 hover:border-amber-300/40 hover:bg-white/[0.1] transition"
        aria-label="Manager Notifications"
      >
        <Bell className="h-4 w-4 text-amber-300" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-ember-500 px-1 text-[10px] font-bold text-white shadow">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 z-50 glass-panel-strong p-4 animate-fade-up">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-3">
            <div>
              <h4 className="text-sm font-semibold text-cream-100">Manager Alerts</h4>
              <p className="text-[11px] text-cream-300/60">Live activity feed</p>
            </div>
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 hover:text-amber-200"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark read
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-cream-300/60">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`group relative rounded-xl border p-3 text-xs transition ${
                    n.read
                      ? 'border-white/5 bg-white/[0.02] text-cream-300/75'
                      : 'border-amber-400/25 bg-amber-500/10 text-cream-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => dismissNotification(n.id)}
                    className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 text-cream-300/60 hover:text-cream-100"
                    aria-label="Dismiss"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <p className="font-semibold text-amber-200 pr-5">{n.title}</p>
                  <p className="mt-1 text-cream-200/80 leading-relaxed">{n.message}</p>
                  <span className="mt-1.5 block text-[10px] text-cream-300/50">{n.time}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
