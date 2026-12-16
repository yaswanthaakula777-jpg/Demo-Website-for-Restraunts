import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Edit3, KeyRound, Lock, ShieldCheck, Smartphone, UserCheck, Wallet } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { useRestaurant } from '../context/RestaurantContext';
import { formatCurrency } from '../utils/formatters';

export function CheckoutPage() {
  const navigate = useNavigate();
  const {
    cart,
    cartTotals,
    tables,
    bookedTableId,
    customerProfile,
    settings,
    createOrder,
  } = useRestaurant();

  const bookedTable = tables.find((t) => t.id === bookedTableId);
  const hasSavedGuest = Boolean(customerProfile?.name);

  const upiEnabled = settings.upiEnabled !== false;
  const cashEnabled = settings.cashEnabled !== false;

  const [editingGuest, setEditingGuest] = useState(!hasSavedGuest);
  const [customerName, setCustomerName] = useState(customerProfile?.name || '');
  const [customerPhone, setCustomerPhone] = useState(customerProfile?.phone || '');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(upiEnabled ? 'UPI' : 'Cash');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!bookedTableId || !bookedTable) {
    return (
      <GlassCard className="p-10 text-center max-w-lg mx-auto space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300">
          <KeyRound className="h-6 w-6" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-cream-100">Table QR Scan Required</h1>
        <p className="text-sm text-cream-300/75">
          Please scan your dining table&apos;s QR code before checking out.
        </p>
        <Link to="/scan" className="btn-primary inline-flex text-sm">
          Scan Table QR
        </Link>
      </GlassCard>
    );
  }

  if (cart.length === 0) {
    return (
      <GlassCard className="p-10 text-center max-w-lg mx-auto space-y-4">
        <h1 className="font-serif text-2xl font-bold text-cream-100">No Items to Checkout</h1>
        <p className="text-sm text-cream-300/75">Add dishes to your cart before placing an order.</p>
        <Link to="/menu" className="btn-primary inline-flex text-sm">
          Return to Menu
        </Link>
      </GlassCard>
    );
  }

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');

    const finalName = (editingGuest ? customerName : customerProfile?.name || customerName).trim();
    const finalPhone = (editingGuest ? customerPhone : customerProfile?.phone || customerPhone).trim();

    if (!finalName) {
      setError('Please enter your name for the kitchen ticket.');
      return;
    }

    const activeMethod =
      paymentMethod === 'UPI' && !upiEnabled
        ? 'Cash'
        : paymentMethod === 'Cash' && !cashEnabled
        ? 'UPI'
        : paymentMethod;

    setSubmitting(true);
    try {
      const { order } = await createOrder({
        customerName: finalName,
        customerPhone: finalPhone,
        tableId: bookedTable.id,
        notes,
        paymentMethod: activeMethod,
      });

      const methodParam = activeMethod === 'Cash' ? 'CASH' : 'UPI';
      navigate(`/payment/${order.id}?method=${methodParam}`);
    } catch (err) {
      setError(err.message || 'Unable to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-amber-300 font-semibold">
          {hasSavedGuest ? 'Quick Repeat Order' : 'Order Confirmation'}
        </p>
        <h1 className="font-serif text-3xl font-bold text-cream-100 mt-1">
          {hasSavedGuest
            ? `Place Another Order for ${bookedTable.name}`
            : `Confirm Your Order for ${bookedTable.name}`}
        </h1>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassCard className="lg:col-span-7 p-6 space-y-5">
          <div className="flex items-center justify-between rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-xs">
            <div className="flex items-center gap-2 font-semibold text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              QR Checked In: {bookedTable.name} ({bookedTable.zone})
            </div>
            <Link to="/menu" className="text-amber-300 hover:underline">
              Back to Menu
            </Link>
          </div>

          {hasSavedGuest && !editingGuest ? (
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
                    Saved Dining Account
                  </p>
                  <p className="text-sm font-bold text-cream-100">
                    {customerProfile.name}
                    {customerProfile.phone ? (
                      <span className="ml-2 font-normal text-xs text-cream-300/80">
                        • {customerProfile.phone}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-[11px] text-cream-300/70">
                    No need to re-enter your details — place your next order directly.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingGuest(true)}
                className="btn-glass py-1.5 px-3 text-xs shrink-0"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-bold text-cream-100">Guest Details</h2>
                {hasSavedGuest && (
                  <button
                    type="button"
                    onClick={() => setEditingGuest(false)}
                    className="text-xs font-semibold text-amber-300 hover:underline"
                  >
                    Use Saved Guest
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-cream-300/75 mb-1.5">Guest Name *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g., Aarav Mehta"
                    className="input-glass"
                  />
                </div>
                <div>
                  <label className="block text-xs text-cream-300/75 mb-1.5">Phone (Optional)</label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98201 00000"
                    className="input-glass"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs text-cream-300/75 mb-1.5">
              Chef Notes / Dietary Preferences
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Less spicy, allergies, special instructions..."
              className="input-glass"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs text-cream-300/75">Payment Method</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {upiEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('UPI')}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                    paymentMethod === 'UPI'
                      ? 'border-amber-400 bg-amber-500/15 text-cream-100'
                      : 'border-white/10 bg-white/[0.03] text-cream-300'
                  }`}
                >
                  <Smartphone className="h-5 w-5 text-amber-300 shrink-0" />
                  <div>
                    <p className="text-xs font-bold">Pay via UPI App</p>
                    <p className="text-[11px] opacity-75">GPay, PhonePe, Paytm, BHIM</p>
                  </div>
                </button>
              )}

              {cashEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('Cash')}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                    paymentMethod === 'Cash'
                      ? 'border-amber-400 bg-amber-500/15 text-cream-100'
                      : 'border-white/10 bg-white/[0.03] text-cream-300'
                  }`}
                >
                  <Wallet className="h-5 w-5 text-amber-300 shrink-0" />
                  <div>
                    <p className="text-xs font-bold">Pay by Cash</p>
                    <p className="text-[11px] opacity-75">Cashier confirms at counter</p>
                  </div>
                </button>
              )}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}
        </GlassCard>

        <GlassCard className="lg:col-span-5 p-6 h-fit space-y-4">
          <h2 className="font-serif text-2xl font-bold text-cream-100">Order Summary</h2>
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1 text-xs">
            {cart.map((item) => (
              <div key={item.id} className="flex justify-between text-cream-200">
                <span>
                  <strong className="text-amber-300">{item.quantity}×</strong> {item.name}
                </span>
                <span className="font-mono">
                  {formatCurrency(item.price * item.quantity, settings.currencySymbol)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-white/10 pt-3 space-y-2 text-xs">
            <div className="flex justify-between text-cream-300/80">
              <span>Subtotal</span>
              <span className="font-mono">
                {formatCurrency(cartTotals.subtotal, settings.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between text-cream-300/80">
              <span>GST ({settings.taxRate}%)</span>
              <span className="font-mono">
                {formatCurrency(cartTotals.tax, settings.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between text-cream-300/80">
              <span>Service Charge ({settings.serviceChargeRate}%)</span>
              <span className="font-mono">
                {formatCurrency(cartTotals.serviceCharge, settings.currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between border-t border-white/10 pt-3 text-base font-bold text-amber-300">
              <span>Total</span>
              <span className="font-mono text-xl">
                {formatCurrency(cartTotals.total, settings.currencySymbol)}
              </span>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-sm disabled:opacity-60">
            <ShieldCheck className="h-4 w-4" />
            {submitting
              ? 'Generating Bill...'
              : paymentMethod === 'UPI' && upiEnabled
              ? 'Place Order & Pay via UPI →'
              : 'Place Order & Proceed to Payment →'}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-cream-300/60">
            <Lock className="h-3 w-3" />
            {hasSavedGuest ? 'Instant repeat-order session active' : 'Details saved for repeat orders at your table'}
          </p>
        </GlassCard>
      </form>
    </div>
  );
}
