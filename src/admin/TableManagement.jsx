import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Plus, QrCode, Search, Users } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { StatusBadge } from '../components/StatusBadge';
import { TableHighlightBadge } from '../components/TableHighlightBadge';
import { useRestaurant } from '../context/RestaurantContext';

const STATUS_OPTIONS = ['Available', 'Occupied', 'Reserved', 'Cleaning'];

export function TableManagement() {
  const { tables, orders, updateTableStatus, vacateTableAndRotateCode, addTable } = useRestaurant();
  const [zoneFilter, setZoneFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newTableForm, setNewTableForm] = useState({
    name: '',
    zone: 'Main Hall',
    capacity: 4,
    waiter: 'Aarav S.',
    bookingCode: '',
  });

  const zones = ['All', ...new Set(tables.map((t) => t.zone))];

  const filtered = tables.filter((t) => {
    const matchZone = zoneFilter === 'All' || t.zone === zoneFilter;
    const matchStatus = statusFilter === 'All' || t.status === statusFilter;
    const matchSearch =
      t.id.toLowerCase().includes(search.toLowerCase()) ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.waiter.toLowerCase().includes(search.toLowerCase()) ||
      String(t.bookingCode || '').includes(search);
    return matchZone && matchStatus && matchSearch;
  });

  const handleAddTable = (e) => {
    e.preventDefault();
    const num = String(tables.length + 1).padStart(2, '0');
    addTable({
      id: `T${num}`,
      name: newTableForm.name.trim() || `Table ${num}`,
      zone: newTableForm.zone,
      capacity: Number(newTableForm.capacity) || 4,
      status: 'Available',
      waiter: newTableForm.waiter || 'Aarav S.',
      bookingCode: newTableForm.bookingCode.replace(/\D/g, '').slice(0, 6),
      currentGuests: 0,
      lastUpdated: 'Just now',
    });
    setShowAdd(false);
    setNewTableForm({ name: '', zone: 'Main Hall', capacity: 4, waiter: 'Aarav S.', bookingCode: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-amber-300 font-semibold">
            Floor Orchestration
          </p>
          <h1 className="font-serif text-3xl font-bold text-cream-100 mt-1">
            Table Management ({tables.length} Tables)
          </h1>
        </div>
        <button type="button" onClick={() => setShowAdd((v) => !v)} className="btn-primary text-xs">
          <Plus className="h-4 w-4" />
          Add New Table
        </button>
      </div>

      {showAdd && (
        <GlassCard className="p-5">
          <h3 className="font-serif text-xl font-bold text-cream-100 mb-3">Create Floor Table</h3>
          <form onSubmit={handleAddTable} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              placeholder={`Table ${String(tables.length + 1).padStart(2, '0')}`}
              value={newTableForm.name}
              onChange={(e) => setNewTableForm((p) => ({ ...p, name: e.target.value }))}
              className="input-glass"
            />
            <select
              value={newTableForm.zone}
              onChange={(e) => setNewTableForm((p) => ({ ...p, zone: e.target.value }))}
              className="input-glass"
            >
              <option value="Main Hall">Main Hall</option>
              <option value="Gold Lounge">Gold Lounge</option>
              <option value="Sky Terrace">Sky Terrace</option>
              <option value="Chef's Counter">Chef&apos;s Counter</option>
            </select>
            <input
              type="number"
              min="2"
              max="16"
              value={newTableForm.capacity}
              onChange={(e) => setNewTableForm((p) => ({ ...p, capacity: e.target.value }))}
              className="input-glass"
              placeholder="Seats"
            />
            <input
              type="text"
              maxLength={4}
              value={newTableForm.bookingCode}
              onChange={(e) => setNewTableForm((p) => ({ ...p, bookingCode: e.target.value }))}
              className="input-glass font-mono"
              placeholder="Unique 4-digit code (auto)"
            />
            <button type="submit" className="btn-primary text-xs">
              Save Table
            </button>
          </form>
        </GlassCard>
      )}

      <GlassCard className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-cream-300/50 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search table, digits, or staff..."
            className="input-glass pl-10"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {zones.map((zone) => (
            <button
              key={zone}
              type="button"
              onClick={() => setZoneFilter(zone)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                zoneFilter === zone
                  ? 'bg-amber-400 text-charcoal-950'
                  : 'bg-white/5 text-cream-200 hover:bg-white/10'
              }`}
            >
              {zone}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {['All', ...STATUS_OPTIONS].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === status
                  ? 'bg-ember-500 text-white'
                  : 'bg-white/5 text-cream-200 hover:bg-white/10'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filtered.map((table) => {
          const tableOrder = orders.find((o) => o.tableId === table.id);
          return (
            <GlassCard key={table.id} hover className="p-4 flex flex-col justify-between gap-3.5">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <TableHighlightBadge tableId={table.id} tables={tables} />
                  <StatusBadge status={table.status} />
                </div>
                {table.status === 'Occupied' && (
                  <div className="rounded-lg border border-white/10 bg-charcoal-950/60 px-2.5 py-1.5 text-xs">
                    <span className="text-cream-300/65">Customer: </span>
                    <strong className="text-cream-100">
                      {tableOrder?.customerName || `${table.currentGuests || 2} Guests`}
                    </strong>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-amber-300/20 bg-charcoal-950/60 px-3 py-2 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-cream-300/75">
                  <QrCode className="h-3.5 w-3.5 text-amber-300" />
                  QR Link: <code className="text-amber-200">/menu?table={table.id}</code>
                </span>
                <Link to="/manager/qr-codes" className="text-[11px] font-semibold text-amber-300 hover:underline">
                  View QR
                </Link>
              </div>

              <div className="flex items-center justify-between text-xs text-cream-200/80 border-y border-white/10 py-2">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-amber-300" />
                  {table.capacity} Seats
                </span>
                <span>Staff: {table.waiter}</span>
              </div>

              <div>
                <p className="text-[11px] uppercase tracking-wider text-cream-300/60 mb-1.5">
                  Update Status
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => updateTableStatus(table.id, opt)}
                      className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                        table.status === opt
                          ? 'bg-amber-400 text-charcoal-950'
                          : 'bg-white/[0.05] text-cream-200/80 hover:bg-white/[0.12]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {table.status !== 'Available' && (
                  <button
                    type="button"
                    onClick={() => vacateTableAndRotateCode(table.id)}
                    className="mt-2 w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 py-1.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25 transition"
                  >
                    <LogOut className="h-3 w-3" />
                    Guest Left → Set Available
                  </button>
                )}
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
