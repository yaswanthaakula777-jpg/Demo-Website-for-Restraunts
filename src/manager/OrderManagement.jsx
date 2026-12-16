import React, { useState } from 'react';
import { ChefHat, Search } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { StatusBadge } from '../components/StatusBadge';
import { TableHighlightBadge } from '../components/TableHighlightBadge';
import { useRestaurant } from '../context/RestaurantContext';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const ORDER_STATUSES = ['All', 'Pending', 'Confirmed', 'Preparing', 'Ready', 'Served', 'Cancelled'];
const NEXT_STATUSES = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Served', 'Cancelled'];

export function OrderManagement() {
  const { orders, tables, updateOrderStatus, sendOrderToKitchen, settings } = useRestaurant();
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  const filtered = orders.filter((o) => {
    const matchStatus = statusFilter === 'All' || o.status === statusFilter;
    const matchSearch =
      o.id.toLowerCase().includes(search.toLowerCase()) ||
      o.tableId.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-amber-300 font-semibold">
          Kitchen &amp; Floor Tickets
        </p>
        <h1 className="font-serif text-3xl font-bold text-cream-100 mt-1">
          Order Management ({orders.length} Orders)
        </h1>
      </div>

      <GlassCard className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-cream-300/50 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, table, or guest..."
            className="input-glass pl-10"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {ORDER_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-amber-400 text-charcoal-950'
                  : 'bg-white/5 text-cream-200 hover:bg-white/10'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </GlassCard>

      {filtered.length === 0 ? (
        <GlassCard className="p-10 text-center text-sm text-cream-300/70">
          No orders yet. Once a customer unlocks an available table and places an order, it will appear here.
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((order) => (
            <GlassCard key={order.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-amber-300">{order.id}</span>
                      <span className="text-xs text-cream-300/70">
                        • {formatDateTime(order.createdAt)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-cream-100">
                        {order.customerName}
                      </span>
                      <TableHighlightBadge tableId={order.tableId} tables={tables} />
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <StatusBadge status={order.status} />
                    <StatusBadge status={order.paymentStatus} />
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-charcoal-950/50 p-3 space-y-1.5 text-xs">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-cream-200">
                      <span>
                        <strong className="text-amber-300">{item.quantity}×</strong> {item.name}
                      </span>
                      <span className="font-mono">
                        {formatCurrency(item.price * item.quantity, settings.currencySymbol)}
                      </span>
                    </div>
                  ))}
                  {order.notes && (
                    <p className="pt-1.5 border-t border-white/10 text-[11px] italic text-amber-200/80">
                      Note: {order.notes}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-white/10">
                <div>
                  <p className="text-[11px] text-cream-300/65">Bill Total (incl. GST &amp; Service)</p>
                  <p className="font-mono text-lg font-bold text-amber-300">
                    {formatCurrency(order.total, settings.currencySymbol)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  {(order.status === 'Pending' || order.status === 'Confirmed') && (
                    <button
                      type="button"
                      onClick={() => sendOrderToKitchen(order.id)}
                      className="btn-primary py-1.5 px-3 text-[11px]"
                    >
                      <ChefHat className="h-3.5 w-3.5" />
                      Send to Kitchen
                    </button>
                  )}
                  {NEXT_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateOrderStatus(order.id, st)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        order.status === st
                          ? 'bg-amber-400 text-charcoal-950'
                          : 'bg-white/[0.06] text-cream-200 hover:bg-white/[0.15]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
