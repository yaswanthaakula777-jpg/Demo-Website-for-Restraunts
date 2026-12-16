import React from 'react';
import { GlassCard } from '../components/GlassCard';

export function KpiGrid({ items }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {items.map((kpi) => {
        const Icon = kpi.icon;
        return (
          <GlassCard key={kpi.label} hover className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-cream-300/65">
                  {kpi.label}
                </p>
                <p className="mt-2 font-serif text-3xl font-bold text-cream-100">
                  {kpi.value}
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-300/25 bg-amber-400/10 text-amber-300">
                <Icon className="h-5 w-5" />
              </div>
            </div>
            {kpi.subtitle && (
              <p className="mt-3 text-xs text-emerald-300/90 font-medium">{kpi.subtitle}</p>
            )}
          </GlassCard>
        );
      })}
    </div>
  );
}
