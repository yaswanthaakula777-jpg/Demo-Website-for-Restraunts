import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Printer, QrCode, Search } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { QRCodeTile } from '../components/QRCodeTile';
import { useRestaurant } from '../context/RestaurantContext';
import { formatRadiusDisplay } from '../utils/geoHelpers';

const STATUSES = ['All', 'Available', 'Occupied', 'Reserved', 'Cleaning'];

export function QRCodeManagement() {
  const { tables, settings } = useRestaurant();
  const [search, setSearch] = useState('');
  const [zone, setZone] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const zones = ['All', ...new Set(tables.map((t) => t.zone))];

  const filtered = tables.filter((t) => {
    const matchZone = zone === 'All' || t.zone === zone;
    const matchStatus = statusFilter === 'All' || t.status === statusFilter;
    const matchSearch =
      t.id.toLowerCase().includes(search.toLowerCase()) ||
      t.name.toLowerCase().includes(search.toLowerCase());
    return matchZone && matchStatus && matchSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-amber-300 font-semibold">
            Per-Table Scannable QR Studio
          </p>
          <h1 className="font-serif text-3xl font-bold text-cream-100 mt-1">
            Table QR Codes ({tables.length} Tables)
          </h1>
        </div>
        <button type="button" onClick={() => window.print()} className="btn-primary text-xs">
          <Printer className="h-4 w-4" />
          Print All QR Table Cards
        </button>
      </div>

      <GlassCard className="p-4 space-y-3 no-print">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-cream-300/50 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by table ID or name (e.g. T01)..."
              className="input-glass pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === st
                    ? 'bg-ember-500 text-white'
                    : 'bg-white/5 text-cream-200 hover:bg-white/10'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-2">
            {zones.map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZone(z)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  zone === z
                    ? 'bg-amber-400 text-charcoal-950'
                    : 'bg-white/5 text-cream-200 hover:bg-white/10'
                }`}
              >
                {z}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-cream-300/75">
            <span className="inline-flex items-center gap-1.5">
              <QrCode className="h-4 w-4 text-amber-300" />
              <span>Each QR opens <code className="text-amber-200">/menu?table=ID</code></span>
            </span>
            {settings.gpsGeofenceEnabled !== false && (
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <MapPin className="h-3.5 w-3.5" />
                {settings.gpsLocationName || 'Main Restaurant'} ({formatRadiusDisplay(settings.allowedRadiusMeters)})
                <Link to="/manager/settings" className="text-amber-300 hover:underline ml-1">
                  Customize
                </Link>
              </span>
            )}
          </div>
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filtered.map((table) => (
          <QRCodeTile
            key={table.id}
            table={table}
            restaurantName={settings.restaurantName}
          />
        ))}
      </div>
    </div>
  );
}
