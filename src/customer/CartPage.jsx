import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { useRestaurant } from '../context/RestaurantContext';
import { formatCurrency } from '../utils/formatters';

export function CartPage() {
  const {
    cart,
    cartTotals,
    tables,
    bookedTableId,
    updateCartQty,
    removeFromCart,
    clearCart,
    settings,
  } = useRestaurant();

  const bookedTable = tables.find((t) => t.id === bookedTableId);

  if (cart.length === 0) {
    return (
      <GlassCard className="p-12 text-center max-w-xl mx-auto space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="font-serif text-3xl font-bold text-cream-100">Your Cart is Empty</h1>
        <p className="text-sm text-cream-300/75">
          {bookedTable
            ? `Explore our curated menu and add signature dishes for ${bookedTable.name}.`
            : 'Scan the QR code on your dining table to open the menu and add dishes.'}
        </p>
        <Link to={bookedTable ? '/menu' : '/scan'} className="btn-primary inline-flex text-sm">
          {bookedTable ? 'Browse Digital Menu' : 'Scan Table QR'}
        </Link>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-amber-300 font-semibold">
            {bookedTable ? `${bookedTable.name} (${bookedTable.zone})` : 'Dining'} Order Summary
          </p>
          <h1 className="font-serif text-3xl font-bold text-cream-100 mt-1">
            Your Dining Cart
          </h1>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="btn-glass text-xs text-rose-300 border-rose-400/25 self-start"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-3">
          {cart.map((item) => (
            <GlassCard key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-20 w-20 rounded-xl object-cover shrink-0 border border-white/10"
                />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-amber-300/80 font-semibold">
                    {item.category}
                  </p>
                  <h3 className="font-serif text-xl font-bold text-cream-100">{item.name}</h3>
                  <p className="font-mono text-sm text-cream-200/80 mt-0.5">
                    {formatCurrency(item.price, settings.currencySymbol)} each
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4">
                <div className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-charcoal-950/70 p-1">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.id, -1)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/10 text-cream-100"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[24px] text-center font-mono text-sm font-bold">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.id, 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/10 text-cream-100"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <span className="font-mono text-base font-bold text-amber-300 min-w-[78px] text-right">
                  {formatCurrency(item.price * item.quantity, settings.currencySymbol)}
                </span>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.id)}
                  className="rounded-lg p-2 text-rose-300/80 hover:bg-rose-500/15 hover:text-rose-200 transition"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </GlassCard>
          ))}
        </div>

        <GlassCard className="lg:col-span-4 p-6 h-fit space-y-4">
          <h2 className="font-serif text-2xl font-bold text-cream-100">Bill Calculation</h2>
          <div className="space-y-2.5 text-sm border-y border-white/10 py-4">
            <div className="flex justify-between text-cream-200/80">
              <span>Subtotal</span>
              <span className="font-mono">
                {formatCurrency(cartTotals.subtotal, settings.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between text-cream-200/80">
              <span>GST ({settings.taxRate}%)</span>
              <span className="font-mono">
                {formatCurrency(cartTotals.tax, settings.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between text-cream-200/80">
              <span>Service Charge ({settings.serviceChargeRate}%)</span>
              <span className="font-mono">
                {formatCurrency(cartTotals.serviceCharge, settings.currencySymbol)}
              </span>
            </div>
          </div>

          <div className="flex justify-between items-center text-lg font-bold text-amber-300">
            <span>Total Payable</span>
            <span className="font-mono text-2xl">
              {formatCurrency(cartTotals.total, settings.currencySymbol)}
            </span>
          </div>

          <Link to="/checkout" className="btn-primary w-full py-3 text-sm">
            Proceed to Checkout
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link to="/menu" className="btn-glass w-full py-2.5 text-xs">
            + Add More Dishes
          </Link>
        </GlassCard>
      </div>
    </div>
  );
}
