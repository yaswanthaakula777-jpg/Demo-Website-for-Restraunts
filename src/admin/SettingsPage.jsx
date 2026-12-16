import React, { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, LocateFixed, MapPin, RotateCcw, Save } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { useRestaurant } from '../context/RestaurantContext';
import { getCurrentCustomerPosition, getFrontendEnvGpsConfig } from '../utils/geoHelpers';

const ENV_GPS = getFrontendEnvGpsConfig();

export function SettingsPage() {
  const {
    settings,
    updateSettings,
    fetchPaymentSettings,
    updatePaymentSettings,
    resetDemoData,
  } = useRestaurant();
  const [form, setForm] = useState(settings);
  const [paymentForm, setPaymentForm] = useState({
    merchantName: settings.merchantName || 'AAKULA YASWANTH',
    merchantUpiId: settings.upiId || '8886123253@ybl',
    upiEnabled: settings.upiEnabled !== false,
    cashEnabled: settings.cashEnabled !== false,
  });
  const [paymentBanner, setPaymentBanner] = useState({ type: '', text: '' });
  const [savingPayment, setSavingPayment] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  useEffect(() => {
    fetchPaymentSettings().then((ps) => {
      if (ps) {
        setPaymentForm({
          merchantName: ps.merchantName || 'AAKULA YASWANTH',
          merchantUpiId: ps.merchantUpiId || settings.upiId || '8886123253@ybl',
          upiEnabled: ps.upiEnabled !== false,
          cashEnabled: ps.cashEnabled !== false,
        });
      }
    });
  }, [fetchPaymentSettings, settings.upiId]);

  const handleSavePaymentSettings = async () => {
    setPaymentBanner({ type: '', text: '' });
    setSavingPayment(true);
    try {
      const updated = await updatePaymentSettings(paymentForm);
      setPaymentForm({
        merchantName: updated.merchantName,
        merchantUpiId: updated.merchantUpiId,
        upiEnabled: updated.upiEnabled,
        cashEnabled: updated.cashEnabled,
      });
      setPaymentBanner({
        type: 'success',
        text: 'Payment settings saved to MongoDB.',
      });
    } catch (err) {
      setPaymentBanner({
        type: 'error',
        text: err.message || 'Unable to save payment settings.',
      });
    } finally {
      setSavingPayment(false);
    }
  };

  const handleUseCurrentLocation = async () => {
    setGpsStatus('Reading current GPS coordinates...');
    try {
      const pos = await getCurrentCustomerPosition();
      setForm((p) => ({
        ...p,
        restaurantLat: Number(pos.lat.toFixed(6)),
        restaurantLng: Number(pos.lng.toFixed(6)),
      }));
      setGpsStatus(
        `Coordinates captured (${pos.lat.toFixed(6)}, ${pos.lng.toFixed(6)}). Click Save Settings to apply.`
      );
    } catch (err) {
      setGpsStatus(err.message);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateSettings({
      ...form,
      taxRate: Number(form.taxRate) || 0,
      serviceChargeRate: Number(form.serviceChargeRate) || 0,
      gpsGeofenceEnabled: Boolean(form.gpsGeofenceEnabled),
      restaurantLat: Number(form.restaurantLat) || ENV_GPS.restaurantLat,
      restaurantLng: Number(form.restaurantLng) || ENV_GPS.restaurantLng,
      allowedRadiusMeters: Math.max(10, Number(form.allowedRadiusMeters) || ENV_GPS.allowedRadiusMeters),
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  const handleReset = () => {
    resetDemoData();
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-amber-300 font-semibold">
          Configuration
        </p>
        <h1 className="font-serif text-3xl font-bold text-cream-100 mt-1">
          Restaurant, GPS Geofence &amp; Payment Settings
        </h1>
      </div>

      {savedBanner && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          Settings saved.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <GlassCard className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-amber-300" />
              <h2 className="font-serif text-xl font-bold text-cream-100">
                GPS Geofence (Inside-Restaurant Verification)
              </h2>
            </div>
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              className="btn-glass py-2 px-3 text-xs border-amber-400/35 text-amber-200"
            >
              <LocateFixed className="h-3.5 w-3.5 text-amber-300" />
              Use My Current GPS Location
            </button>
          </div>

          <label className="flex items-center gap-3 cursor-pointer text-sm text-cream-200">
            <input
              type="checkbox"
              checked={form.gpsGeofenceEnabled !== false}
              onChange={(e) =>
                setForm((p) => ({ ...p, gpsGeofenceEnabled: e.target.checked }))
              }
              className="h-4 w-4 accent-amber-400"
            />
            Require customer GPS location inside restaurant radius to scan &amp; order
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-cream-300/75 mb-1.5">
                Restaurant Latitude
              </label>
              <input
                type="number"
                step="any"
                value={form.restaurantLat ?? ENV_GPS.restaurantLat}
                onChange={(e) => setForm((p) => ({ ...p, restaurantLat: e.target.value }))}
                className="input-glass font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-cream-300/75 mb-1.5">
                Restaurant Longitude
              </label>
              <input
                type="number"
                step="any"
                value={form.restaurantLng ?? ENV_GPS.restaurantLng}
                onChange={(e) => setForm((p) => ({ ...p, restaurantLng: e.target.value }))}
                className="input-glass font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-cream-300/75 mb-1.5">
                Allowed Radius (Meters)
              </label>
              <input
                type="number"
                min="10"
                max="100000"
                value={form.allowedRadiusMeters ?? ENV_GPS.allowedRadiusMeters}
                onChange={(e) => setForm((p) => ({ ...p, allowedRadiusMeters: e.target.value }))}
                className="input-glass font-mono"
              />
            </div>
          </div>

          {gpsStatus && (
            <p className="text-xs text-amber-200 bg-amber-500/10 border border-amber-400/25 rounded-lg px-3 py-2">
              {gpsStatus}
            </p>
          )}
        </GlassCard>

        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-amber-300" />
            <h2 className="font-serif text-xl font-bold text-cream-100">
              Payment Settings (Native UPI Intent &amp; Cash)
            </h2>
          </div>

          {paymentBanner.text && (
            <div
              className={`rounded-xl border px-4 py-2.5 text-xs ${
                paymentBanner.type === 'error'
                  ? 'border-rose-400/45 bg-rose-500/15 text-rose-100'
                  : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100'
              }`}
            >
              {paymentBanner.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-cream-300/75 mb-1.5">Merchant Name</label>
              <input
                type="text"
                value={paymentForm.merchantName}
                onChange={(e) =>
                  setPaymentForm((p) => ({ ...p, merchantName: e.target.value }))
                }
                placeholder="e.g. AAKULA YASWANTH"
                className="input-glass"
              />
            </div>
            <div>
              <label className="block text-xs text-cream-300/75 mb-1.5">
                Merchant UPI ID (VPA)
              </label>
              <input
                type="text"
                value={paymentForm.merchantUpiId}
                onChange={(e) =>
                  setPaymentForm((p) => ({ ...p, merchantUpiId: e.target.value }))
                }
                placeholder="e.g. 8886123253@ybl"
                className="input-glass font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2.5 cursor-pointer text-sm text-cream-200">
              <input
                type="checkbox"
                checked={Boolean(paymentForm.upiEnabled)}
                onChange={(e) =>
                  setPaymentForm((p) => ({ ...p, upiEnabled: e.target.checked }))
                }
                className="h-4 w-4 accent-amber-400"
              />
              Enable Native UPI Payments
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer text-sm text-cream-200">
              <input
                type="checkbox"
                checked={Boolean(paymentForm.cashEnabled)}
                onChange={(e) =>
                  setPaymentForm((p) => ({ ...p, cashEnabled: e.target.checked }))
                }
                className="h-4 w-4 accent-amber-400"
              />
              Enable Cash Payments
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={savingPayment}
              onClick={handleSavePaymentSettings}
              className="btn-primary py-2 px-4 text-xs"
            >
              <Save className="h-3.5 w-3.5" />
              {savingPayment ? 'Saving...' : 'Save Payment Settings'}
            </button>
          </div>
        </GlassCard>

        <GlassCard className="p-6 space-y-4">
          <h2 className="font-serif text-xl font-bold text-cream-100">Brand &amp; Tax Profile</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-cream-300/75 mb-1.5">Restaurant Name</label>
              <input
                type="text"
                value={form.restaurantName}
                onChange={(e) => setForm((p) => ({ ...p, restaurantName: e.target.value }))}
                className="input-glass"
              />
            </div>
            <div>
              <label className="block text-xs text-cream-300/75 mb-1.5">Tagline</label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
                className="input-glass"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-cream-300/75 mb-1.5">Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                className="input-glass"
              />
            </div>
            <div>
              <label className="block text-xs text-cream-300/75 mb-1.5">GSTIN</label>
              <input
                type="text"
                value={form.gstin}
                onChange={(e) => setForm((p) => ({ ...p, gstin: e.target.value }))}
                className="input-glass font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-cream-300/75 mb-1.5">Contact Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="input-glass font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs text-cream-300/75 mb-1.5">GST Tax Rate (%)</label>
              <input
                type="number"
                min="0"
                max="28"
                value={form.taxRate}
                onChange={(e) => setForm((p) => ({ ...p, taxRate: e.target.value }))}
                className="input-glass"
              />
            </div>
            <div>
              <label className="block text-xs text-cream-300/75 mb-1.5">Service Charge (%)</label>
              <input
                type="number"
                min="0"
                max="20"
                value={form.serviceChargeRate}
                onChange={(e) => setForm((p) => ({ ...p, serviceChargeRate: e.target.value }))}
                className="input-glass"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 pt-2 cursor-pointer text-sm text-cream-200">
            <input
              type="checkbox"
              checked={Boolean(form.autoConfirmTableOrders)}
              onChange={(e) =>
                setForm((p) => ({ ...p, autoConfirmTableOrders: e.target.checked }))
              }
              className="h-4 w-4 accent-amber-400"
            />
            Auto-confirm incoming table QR orders immediately
          </label>
        </GlassCard>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={handleReset} className="btn-glass text-xs text-rose-300 border-rose-400/30">
            <RotateCcw className="h-4 w-4" />
            Clear All Reservations &amp; Customers
          </button>
          <button type="submit" className="btn-primary text-sm">
            <Save className="h-4 w-4" />
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
