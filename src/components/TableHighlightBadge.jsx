import React from 'react';
import { MapPin } from 'lucide-react';

export function TableHighlightBadge({ tableId, tables = [], showZone = true, className = '' }) {
  const table = tables.find((t) => t.id === tableId);
  const tableName = table?.name || `Table ${String(tableId || '').replace(/^T/i, '')}`;
  const zoneText = showZone && table?.zone ? ` • ${table.zone}` : '';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border border-amber-400/65 bg-gradient-to-r from-amber-400/25 via-amber-500/20 to-ember-500/25 px-2.5 py-1 text-xs font-extrabold tracking-wide text-amber-200 shadow-glow ${className}`}
    >
      <MapPin className="h-3.5 w-3.5 text-amber-300 shrink-0" />
      <span>
        {tableName} ({tableId}){zoneText}
      </span>
    </span>
  );
}
