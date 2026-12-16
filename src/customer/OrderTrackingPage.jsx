import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, ChefHat, Clock, CreditCard, Flame, LogOut, Printer, Utensils } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { StatusBadge } from '../components/StatusBadge';
import { TableHighlightBadge } from '../components/TableHighlightBadge';
import { useRestaurant } from '../context/RestaurantContext';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const STEPS = [
  { key: 'Pending', label: 'Order Placed', icon: Clock },
  { key: 'Confirmed', label: 'Confirmed', icon: Check },
  { key: 'Preparing', label: 'In Kitchen', icon: Flame },
  { key: 'Ready', label: 'Plated & Ready', icon: ChefHat },
  { key: 'Served', label: 'Served at Table', icon: Utensils },
];

export function OrderTrackingPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { orders, tables, lastOrderId, bookedTableId, vacateTableAndRotateCode, settings } = useRestaurant();
  const [selectedId, setSelectedId] = useState(orderId || lastOrderId || orders[0]?.id);

  const activeOrder = orders.find((o) => o.id === (orderId || selectedId)) || orders[0];

  const handleLeaveRestaurant = async () => {
    if (!activeOrder) return;
    await vacateTableAndRotateCode(activeOrder.tableId);
    navigate('/');
  };

  const currentIdx = activeOrder
    ? Math.max(0, STEPS.findIndex((s) => s.key === activeOrder.status))
    : 0;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-amber-300 font-semibold">
            Live Kitchen Telemetry
          </p>
          <h1 className="font-serif text-3xl font-bold text-cream-100 mt-1">
            Order Tracking
          </h1>
        </div>

        <select
          value={activeOrder?.id || ''}
          onChange={(e) => setSelectedId(e.target.value)}
          className="input-glass max-w-xs font-mono text-xs"
          aria-label="Select order to track"
        >
          {orders.map((o) => (
            <option key={o.id} value={o.id} className="bg-charcoal-900">
              {o.id} • {o.tableId} ({o.status})
            </option>
          ))}
        </select>
      </div>

      {activeOrder ? (
        <GlassCard className="p-6 sm:p-8 space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-lg font-bold text-amber-300">
                  {activeOrder.id}
                </span>
                <span className="text-xs text-cream-300/75">
                  • {formatDateTime(activeOrder.createdAt)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-cream-300/75">
                  Guest: <strong className="text-sm text-cream-100">{activeOrder.customerName}</strong>
                </span>
                <TableHighlightBadge tableId={activeOrder.tableId} tables={tables} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={activeOrder.status} />
              <StatusBadge status={activeOrder.paymentStatus} />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const completed = idx <= currentIdx && activeOrder.status !== 'Cancelled';
              const isCurrent = idx === currentIdx && activeOrder.status !== 'Cancelled';
              return (
                <div
                  key={step.key}
                  className={`rounded-xl border p-3 text-center transition ${
                    isCurrent
                      ? 'border-amber-400 bg-amber-500/20 shadow-glow'
                      : completed
                      ? 'border-emerald-400/40 bg-emerald-500/10'
                      : 'border-white/10 bg-white/[0.02] opacity-55'
                  }`}
                >
                  <div
                    className={`mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full ${
                      isCurrent
                        ? 'bg-amber-400 text-charcoal-950'
                        : completed
                        ? 'bg-emerald-500/25 text-emerald-300'
                        : 'bg-white/10 text-cream-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="text-xs font-semibold text-cream-100">{step.label}</p>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-white/10 bg-charcoal-950/50 p-4 space-y-2.5 text-sm">
            <h3 className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
              Order Items
            </h3>
            {activeOrder.items.map((item) => (
              <div key={item.id} className="flex justify-between text-xs sm:text-sm text-cream-200">
                <span>
                  <strong className="text-amber-300">{item.quantity}×</strong> {item.name}
                </span>
                <span className="font-mono">
                  {formatCurrency(item.price * item.quantity, settings.currencySymbol)}
                </span>
              </div>
            ))}
            <div className="border-t border-white/10 pt-2.5 flex justify-between font-bold text-amber-300">
              <span>Total (incl. GST &amp; Service)</span>
              <span className="font-mono">
                {formatCurrency(activeOrder.total, settings.currencySymbol)}
              </span>
            </div>
          </div>

          {activeOrder.paymentStatus === 'Paid' && (
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-xs text-emerald-100">
              Payment verified by cashier! Your downloadable digital receipt is ready on the payment page.
            </div>
          )}
          {activeOrder.paymentStatus === 'Verifying' && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-3 text-xs text-amber-100">
              Payment submitted and awaiting cashier verification in the restaurant bank account.
            </div>
          )}
          {activeOrder.paymentStatus === 'Rejected' && (
            <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-100">
              Your previous payment verification was rejected. Please open the payment page to resubmit your transaction reference or pay by Cash.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link to="/menu" className="btn-glass text-xs">
              + Order More Dishes (No Re-entry Needed)
            </Link>
            <div className="flex flex-wrap gap-2.5">
              <Link to={`/payment/${activeOrder.id}`} className="btn-primary text-xs">
                <CreditCard className="h-4 w-4" />
                {activeOrder.paymentStatus === 'Paid'
                  ? 'View Digital Receipt'
                  : 'Pay Bill / Payment Status'}
              </Link>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-glass text-xs"
              >
                <Printer className="h-4 w-4 text-amber-300" />
                Print Receipt
              </button>
              {bookedTableId === activeOrder.tableId && activeOrder.paymentStatus === 'Paid' && (
                <button
                  type="button"
                  onClick={handleLeaveRestaurant}
                  className="btn-glass text-xs border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/20"
                >
                  <LogOut className="h-4 w-4" />
                  Finish Dining &amp; Leave Table
                </button>
              )}
            </div>
          </div>
        </GlassCard>
      ) : (
        <GlassCard className="p-10 text-center space-y-4">
          <h2 className="font-serif text-2xl font-bold text-cream-100">No Orders Placed Yet</h2>
          <p className="text-sm text-cream-300/75">
            Scan a table QR code and place an order from the menu to track it live.
          </p>
          <div className="flex justify-center gap-3">
            <Link to="/scan" className="btn-primary text-xs">
              Scan Table QR
            </Link>
            <Link to="/menu" className="btn-glass text-xs">
              Digital Menu
            </Link>
          </div>
        </GlassCard>
      )}
    </div>
  );
}
