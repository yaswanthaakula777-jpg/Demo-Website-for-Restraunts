import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Flame, Leaf, Search, ShoppingBag, Sparkles } from 'lucide-react';
import { FoodCard } from '../components/FoodCard';
import { GlassCard } from '../components/GlassCard';
import { useRestaurant } from '../context/RestaurantContext';
import { formatCurrency } from '../utils/formatters';

export function CustomerMenuPage() {
  const {
    categories,
    menuItems,
    bookedTableId,
    customerProfile,
    tables,
    cartCount,
    cartTotals,
    settings,
  } = useRestaurant();

  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [bestsellerOnly, setBestsellerOnly] = useState(false);

  const currentTable = tables.find((t) => t.id === bookedTableId);
  if (!currentTable) return null;

  const filteredItems = menuItems.filter((item) => {
    const matchCat = activeCategory === 'All' || item.category === activeCategory;
    const matchVeg = !vegOnly || item.isVeg;
    const matchBest = !bestsellerOnly || item.isBestseller;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchCat && matchVeg && matchBest && matchSearch;
  });

  return (
    <div className="space-y-6">
      <GlassCard className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-200 mb-2">
            <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
            {customerProfile?.name
              ? `Welcome back, ${customerProfile.name} • ${currentTable.name} (${currentTable.zone})`
              : `QR Checked In: ${currentTable.name} (${currentTable.zone})`}
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-cream-100">
            Digital Tasting Menu
          </h1>
          <p className="text-xs sm:text-sm text-cream-300/75 mt-1">
            Browse dishes and add them directly to your order for {currentTable.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link to="/track" className="btn-glass py-3 px-4 text-xs">
            Track Orders
          </Link>
          <Link to="/cart" className="btn-primary py-3 px-5 text-sm">
            <ShoppingBag className="h-4 w-4" />
            Cart ({cartCount}) • {formatCurrency(cartTotals.total, settings.currencySymbol)}
          </Link>
        </div>
      </GlassCard>

      <GlassCard className="p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-cream-300/50 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search truffle, salmon, burger, dessert..."
              className="input-glass pl-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setVegOnly((v) => !v)}
              className={`btn-glass py-2 px-3.5 text-xs ${
                vegOnly ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200' : ''
              }`}
            >
              <Leaf className="h-3.5 w-3.5 text-emerald-400" />
              Pure Veg
            </button>
            <button
              type="button"
              onClick={() => setBestsellerOnly((v) => !v)}
              className={`btn-glass py-2 px-3.5 text-xs ${
                bestsellerOnly ? 'border-amber-400/60 bg-amber-500/20 text-amber-200' : ''
              }`}
            >
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              Chef&apos;s Picks
            </button>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {['All', ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                activeCategory === cat
                  ? 'bg-gradient-to-r from-[#F5D67B] to-[#F97316] text-charcoal-950'
                  : 'bg-white/[0.05] text-cream-200 hover:bg-white/[0.12]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </GlassCard>

      {filteredItems.length === 0 ? (
        <GlassCard className="p-12 text-center space-y-2">
          <p className="font-serif text-2xl text-cream-100">No dishes match your filter</p>
          <p className="text-xs text-cream-300/70">Try clearing your search or switching category.</p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item) => (
            <FoodCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
