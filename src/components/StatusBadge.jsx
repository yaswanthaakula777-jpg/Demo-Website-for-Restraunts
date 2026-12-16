import React from 'react';

const STATUS_STYLES = {
  Available: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  Occupied: 'bg-orange-500/15 text-orange-300 border-orange-400/30',
  Reserved: 'bg-amber-500/15 text-amber-200 border-amber-400/30',
  Cleaning: 'bg-sky-500/15 text-sky-300 border-sky-400/30',

  Pending: 'bg-amber-500/15 text-amber-200 border-amber-400/30',
  Confirmed: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
  Preparing: 'bg-orange-500/20 text-orange-300 border-orange-400/40',
  Ready: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  Served: 'bg-purple-500/15 text-purple-300 border-purple-400/30',
  Cancelled: 'bg-rose-500/15 text-rose-300 border-rose-400/30',

  Paid: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
  Failed: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
  Initiated: 'bg-sky-500/15 text-sky-300 border-sky-400/35',
  Verifying: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  Rejected: 'bg-rose-500/15 text-rose-300 border-rose-400/35',

  PENDING: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
  INITIATED: 'bg-sky-500/15 text-sky-300 border-sky-400/35',
  VERIFYING: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  PAID: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
  FAILED: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
  REJECTED: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
};

export function StatusBadge({ status, className = '' }) {
  const style =
    STATUS_STYLES[status] || 'bg-white/10 text-cream-200 border-white/20';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${style} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
