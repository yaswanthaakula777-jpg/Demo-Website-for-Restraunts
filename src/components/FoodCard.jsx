import React from 'react';
import { Flame, Minus, Plus, ShoppingBag, Star } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { formatCurrency } from '../utils/formatters';

export function FoodCard({ item }) {
  const { cart, addToCart, updateCartQty, settings } = useRestaurant();
  const inCart = cart.find((c) => c.id === item.id);

  return (
    <div className="group glass-panel flex flex-col overflow-hidden hover:border-amber-300/30 animate-fade-up">
      <div className="relative h-44 w-full overflow-hidden bg-charcoal-900">
        <img
          src={item.image}
          alt={item.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/90 via-charcoal-950/20 to-transparent" />

        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
              item.isVeg
                ? 'border-emerald-400/50 bg-emerald-950/80 text-emerald-300'
                : 'border-rose-400/50 bg-rose-950/80 text-rose-300'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${item.isVeg ? 'bg-emerald-400' : 'bg-rose-400'}`} />
            {item.isVeg ? 'Veg' : 'Non-Veg'}
          </span>
          {item.isBestseller && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/90 px-2 py-0.5 text-[11px] font-bold text-charcoal-950">
              <Flame className="h-3 w-3" />
              Chef&apos;s Pick
            </span>
          )}
        </div>

        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs text-cream-200">
          <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {item.rating}
          </span>
          <span className="rounded-full bg-black/60 px-2 py-0.5">
            {item.prepTime} min • {item.calories} kcal
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-amber-300/80 font-semibold">
            {item.category}
          </p>
          <h3 className="mt-1 font-serif text-xl font-bold text-cream-100 leading-snug">
            {item.name}
          </h3>
          <p className="mt-1.5 text-xs text-cream-300/75 line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between pt-3 border-t border-white/10">
          <div>
            <span className="text-lg font-bold text-amber-300">
              {formatCurrency(item.price, settings.currencySymbol)}
            </span>
          </div>

          {inCart ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-2 py-1">
              <button
                type="button"
                onClick={() => updateCartQty(item.id, -1)}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-charcoal-900/80 text-amber-200 hover:bg-amber-500 hover:text-charcoal-950 transition"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[20px] text-center text-sm font-bold text-cream-100">
                {inCart.quantity}
              </span>
              <button
                type="button"
                onClick={() => updateCartQty(item.id, 1)}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-charcoal-900/80 text-amber-200 hover:bg-amber-500 hover:text-charcoal-950 transition"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(item, 1)}
              className="btn-primary py-2 px-3.5 text-xs"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Add
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
