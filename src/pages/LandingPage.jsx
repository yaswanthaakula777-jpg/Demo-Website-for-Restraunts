import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, QrCode, Sparkles, UtensilsCrossed } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { useRestaurant } from '../context/RestaurantContext';
import { formatCurrency } from '../utils/formatters';

export function LandingPage() {
  const { menuItems, tables, bookedTableId, settings } = useRestaurant();

  const activeTable = tables.find((t) => t.id === bookedTableId);
  const featuredDishes = menuItems.filter((m) => m.isBestseller).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12 space-y-12">
      <section className="glass-panel p-6 sm:p-10 space-y-6 animate-fade-up">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-4 py-1.5 text-xs font-semibold text-emerald-200">
          <QrCode className="h-3.5 w-3.5 text-emerald-300" />
          {activeTable ? `${activeTable.name} (${activeTable.zone}) • QR Unlocked` : 'QR Dining Active'}
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl font-bold leading-tight text-cream-100">
          Welcome to{' '}
          <span className="gold-gradient-text">{settings.restaurantName}</span>
        </h1>

        <p className="text-base text-cream-200/80 max-w-2xl leading-relaxed">
          Your table QR is verified. Browse our curated menu across 6 categories and send food orders directly to your table and kitchen.
        </p>

        <div className="flex flex-wrap gap-3 pt-1">
          <Link to="/menu" className="btn-primary px-6 py-3 text-sm">
            <UtensilsCrossed className="h-4 w-4" />
            Open Menu for {activeTable?.name || 'Your Table'}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/track" className="btn-glass px-5 py-3 text-sm">
            <Sparkles className="h-4 w-4 text-amber-300" />
            Track Orders
          </Link>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-amber-300 font-semibold">
              Chef&apos;s Selection
            </p>
            <h2 className="font-serif text-3xl font-bold text-cream-100 mt-1">
              Signature Culinary Creations
            </h2>
          </div>
          <Link to="/menu" className="btn-glass py-2 px-4 text-xs">
            View Full Menu ({menuItems.length})
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredDishes.map((dish) => (
            <GlassCard key={dish.id} className="group overflow-hidden flex flex-col">
              <div className="h-44 overflow-hidden relative">
                <img
                  src={dish.image}
                  alt={dish.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950 via-transparent to-transparent" />
                <span className="absolute bottom-3 left-3 font-mono text-sm font-bold text-amber-300">
                  {formatCurrency(dish.price, settings.currencySymbol)}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-serif text-lg font-bold text-cream-100">{dish.name}</h3>
                  <p className="mt-1 text-xs text-cream-300/75 line-clamp-2">{dish.description}</p>
                </div>
                <Link
                  to="/menu"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:text-amber-200"
                >
                  Order to {activeTable?.name || 'Table'} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </GlassCard>
          ))}
        </div>
      </section>
    </div>
  );
}
