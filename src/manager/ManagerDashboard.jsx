import React from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  CheckCircle2,
  ChefHat,
  ClipboardList,
  CreditCard,
  Flame,
  Grid,
  IndianRupee,
  LogOut,
  QrCode,
  Receipt,
  Send,
  Settings,
} from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { StatusBadge } from '../components/StatusBadge';
import { TableHighlightBadge } from '../components/TableHighlightBadge';
import { useRestaurant } from '../context/RestaurantContext';
import { KpiGrid } from '../dashboards/KpiGrid';
import { formatCurrency, formatTime } from '../utils/formatters';

export function ManagerDashboard() {
  const {
    orders,
    tables,
    bills,
    payments,
    notifications,
    markAllRead,
    sendOrderToKitchen,
    updateOrderStatus,
    vacateTableAndRotateCode,
    settings,
  } = useRestaurant();

  const verifyingPaymentsCount = payments.filter((p) => p.paymentStatus === 'VERIFYING').length;
  const availableTables = tables.filter((t) => t.status === 'Available');
  const occupiedTables = tables.filter((t) => t.status === 'Occupied');
  const awaitingKitchenOrders = orders.filter(
    (o) => o.status === 'Pending' || o.status === 'Confirmed'
  );
  const kitchenQueueOrders = orders.filter(
    (o) => o.status === 'Preparing' || o.status === 'Ready'
  );
  const totalRevenue = bills
    .filter((b) => b.paymentStatus === 'Paid')
    .reduce((sum, b) => sum + b.total, 0);

  const kpis = [
    {
      label: 'Available Tables',
      value: `${availableTables.length} / ${tables.length}`,
      icon: QrCode,
      subtitle: 'Ready for QR scan dine-in',
    },
    {
      label: 'Occupied Tables',
      value: `${occupiedTables.length} / ${tables.length}`,
      icon: Grid,
      subtitle: `${tables.filter((t) => t.status === 'Cleaning').length} cleaning`,
    },
    {
      label: 'Awaiting Kitchen Dispatch',
      value: String(awaitingKitchenOrders.length),
      icon: Send,
      subtitle: `${kitchenQueueOrders.length} active in kitchen`,
    },
    {
      label: 'Settled Revenue',
      value: formatCurrency(totalRevenue, settings.currencySymbol),
      icon: IndianRupee,
      subtitle: `${bills.filter((b) => b.paymentStatus === 'Paid').length} paid invoices`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-amber-300 font-semibold">
            Manager Command Center
          </p>
          <h1 className="font-serif text-3xl font-bold text-cream-100 mt-1">
            Table QR Orders &amp; Kitchen Dispatch
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/manager/qr-codes" className="btn-glass text-xs">
            <QrCode className="h-4 w-4 text-amber-300" />
            Table QR Codes (20)
          </Link>
          <Link to="/manager/orders" className="btn-glass text-xs">
            <ClipboardList className="h-4 w-4 text-amber-300" />
            All Orders
          </Link>
          <Link to="/manager/payments" className="btn-primary text-xs">
            <CreditCard className="h-4 w-4" />
            Verify Payments ({verifyingPaymentsCount})
          </Link>
          <Link to="/manager/billing" className="btn-glass text-xs">
            <Receipt className="h-4 w-4 text-amber-300" />
            Billing &amp; Invoices
          </Link>
          <Link to="/manager/settings" className="btn-glass text-xs">
            <Settings className="h-4 w-4 text-amber-300" />
            Payment Settings
          </Link>
        </div>
      </div>

      <KpiGrid items={kpis} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-6 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Send className="h-5 w-5 text-amber-300" />
              <div>
                <h2 className="font-serif text-xl font-bold text-cream-100">
                  Incoming Table Orders ({awaitingKitchenOrders.length})
                </h2>
                <p className="text-xs text-cream-300/65">
                  Review ordered food details and send to kitchen
                </p>
              </div>
            </div>
            <Link to="/manager/orders" className="text-xs font-semibold text-amber-300">
              All Orders →
            </Link>
          </div>

          {awaitingKitchenOrders.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-8 text-center text-xs text-cream-300/65">
              No incoming table orders waiting to be sent to the kitchen.
            </div>
          ) : (
            <div className="space-y-3">
              {awaitingKitchenOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-amber-300">{order.id}</span>
                        <StatusBadge status={order.status} />
                        <StatusBadge status={order.paymentStatus} />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-cream-100">
                        <span>
                          Customer: <strong className="text-sm text-cream-50">{order.customerName}</strong>
                        </span>
                        <TableHighlightBadge tableId={order.tableId} tables={tables} />
                      </div>
                      <p className="text-[11px] text-cream-300/75">
                        {formatTime(order.createdAt)} •{' '}
                        <span className="font-mono font-bold text-amber-200">
                          {formatCurrency(order.total, settings.currencySymbol)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-charcoal-950/70 p-3 space-y-1 text-xs">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-cream-100">
                        <span>
                          <strong className="text-ember-400">{item.quantity}×</strong> {item.name}
                        </span>
                        <span className="font-mono text-cream-300/80">
                          {formatCurrency(item.price * item.quantity, settings.currencySymbol)}
                        </span>
                      </div>
                    ))}
                    {order.notes && (
                      <p className="pt-1.5 border-t border-white/10 text-[11px] italic text-amber-200">
                        Chef Note: {order.notes}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => sendOrderToKitchen(order.id)}
                    className="btn-primary w-full py-2.5 text-xs"
                  >
                    <ChefHat className="h-4 w-4" />
                    Send Ordered Food to Kitchen
                  </button>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard className="lg:col-span-6 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-ember-400" />
              <div>
                <h2 className="font-serif text-xl font-bold text-cream-100">
                  Kitchen Live Queue ({kitchenQueueOrders.length})
                </h2>
                <p className="text-xs text-cream-300/65">
                  Orders sent to kitchen • Mark Ready or Served
                </p>
              </div>
            </div>
          </div>

          {kitchenQueueOrders.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-8 text-center text-xs text-cream-300/65">
              No dishes currently cooking in the kitchen.
            </div>
          ) : (
            <div className="space-y-3">
              {kitchenQueueOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-amber-300">{order.id}</span>
                      <StatusBadge status={order.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-cream-100">{order.customerName}</span>
                      <TableHighlightBadge tableId={order.tableId} tables={tables} showZone={false} />
                    </div>
                  </div>

                  <ul className="space-y-1 text-xs text-cream-200 bg-charcoal-950/60 rounded-xl p-3 border border-white/10">
                    {order.items.map((item) => (
                      <li key={item.id}>
                        <strong className="text-amber-300">{item.quantity}×</strong> {item.name}
                      </li>
                    ))}
                    {order.notes && (
                      <li className="pt-1 border-t border-white/10 italic text-amber-200">
                        Note: {order.notes}
                      </li>
                    )}
                  </ul>

                  <div className="flex gap-2">
                    {order.status === 'Preparing' && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'Ready')}
                        className="btn-primary flex-1 py-2 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Plated &amp; Ready
                      </button>
                    )}
                    {order.status === 'Ready' && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'Served')}
                        className="btn-glass flex-1 py-2 text-xs border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/20"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark Served at {order.tableId}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {occupiedTables.length > 0 && (
        <GlassCard className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-2xl font-bold text-cream-100">
                Active QR Tables ({occupiedTables.length} Occupied)
              </h2>
              <p className="text-xs text-cream-300/70">
                When a guest finishes dining and leaves, reset the table to Available for the next QR scan.
              </p>
            </div>
            <Link to="/manager/tables" className="text-xs font-semibold text-amber-300 hover:underline">
              Manage All 20 Tables →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {occupiedTables.map((table) => {
              const latestOrder = orders.find((o) => o.tableId === table.id);
              return (
                <div
                  key={table.id}
                  className="rounded-xl border border-orange-400/35 bg-orange-500/10 p-3.5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <TableHighlightBadge tableId={table.id} tables={tables} />
                      <StatusBadge status={table.status} />
                    </div>
                    <div className="rounded-lg bg-charcoal-950/60 border border-white/10 px-3 py-2 text-xs">
                      <p className="text-[10px] uppercase tracking-wider text-cream-300/60">
                        Customer Seated
                      </p>
                      <p className="font-semibold text-cream-100 mt-0.5">
                        {latestOrder?.customerName || `${table.currentGuests || 2} Dine-In Guests`}
                      </p>
                      <p className="text-[11px] text-cream-300/70">
                        {table.capacity} Seats • {table.zone}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => vacateTableAndRotateCode(table.id)}
                    className="btn-glass w-full py-2 text-xs border-amber-400/35 text-amber-200 hover:bg-amber-400 hover:text-charcoal-950"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Guest Left → Set Available
                  </button>
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}

      <GlassCard className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <BellRing className="h-5 w-5 text-amber-300" />
            <h2 className="font-serif text-xl font-bold text-cream-100">Live Alerts</h2>
          </div>
          <button
            type="button"
            onClick={markAllRead}
            className="text-xs font-semibold text-amber-300 hover:text-amber-200"
          >
            Mark all read
          </button>
        </div>

        {notifications.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-8 text-center text-xs text-cream-300/65">
            No notifications yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[340px] overflow-y-auto pr-1">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-3 text-xs ${
                  n.read
                    ? 'border-white/10 bg-white/[0.02] text-cream-300/75'
                    : 'border-amber-400/30 bg-amber-500/10 text-cream-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-amber-200">{n.title}</p>
                  <span className="text-[10px] text-cream-300/50">{n.time}</span>
                </div>
                <p className="mt-1 text-cream-200/80">{n.message}</p>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
