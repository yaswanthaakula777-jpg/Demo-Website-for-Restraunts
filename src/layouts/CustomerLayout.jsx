import React, { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { Activity, ArrowLeft, QrCode, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { BrandEmblem } from '../assets/brandLogo';
import { QrGateScreen } from '../components/QrGateScreen';
import { useRestaurant } from '../context/RestaurantContext';
import { formatCurrency } from '../utils/formatters';

export function CustomerLayout() {
  const {
    tables,
    bookedTableId,
    scanTableQr,
    cartCount,
    cartTotals,
    settings,
  } = useRestaurant();

  const location = useLocation();
  const [searchParams] = useSearchParams();
  const tableParam = searchParams.get('table');
  const [qrScanError, setQrScanError] = useState('');
  const [verifyingQr, setVerifyingQr] = useState(false);

  const isViewingPaymentReceipt =
    location.pathname.startsWith('/payment/') && !tableParam;

  const verifyCurrentUrlQr = useCallback(() => {
    if (!tableParam) return Promise.resolve();
    const normalized = tableParam.trim().toUpperCase();
    setVerifyingQr(true);
    setQrScanError('');
    return scanTableQr(normalized).then((res) => {
      setVerifyingQr(false);
      if (!res.success) {
        setQrScanError(res.error);
      }
    });
  }, [tableParam, scanTableQr]);

  useEffect(() => {
    let active = true;
    if (!tableParam) {
      setQrScanError('');
      return;
    }

    const normalized = tableParam.trim().toUpperCase();
    if (normalized === bookedTableId) {
      setQrScanError('');
      return;
    }

    setVerifyingQr(true);
    setQrScanError('');
    scanTableQr(normalized).then((res) => {
      if (!active) return;
      setVerifyingQr(false);
      if (!res.success) {
        setQrScanError(res.error);
      }
    });

    return () => {
      active = false;
    };
  }, [tableParam, bookedTableId, scanTableQr]);

  if (verifyingQr) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="glass-panel p-8 text-center space-y-2 max-w-sm w-full">
          <p className="font-serif text-xl font-bold text-amber-300">
            Verifying GPS &amp; Table QR...
          </p>
          <p className="text-xs text-cream-300/75">
            Checking inside-restaurant GPS location and table availability.
          </p>
        </div>
      </div>
    );
  }

  const activeTable = tables.find((t) => t.id === bookedTableId);

  if (qrScanError || ((!bookedTableId || !activeTable) && !isViewingPaymentReceipt)) {
    return (
      <QrGateScreen
        initialError={qrScanError}
        onRetryScan={tableParam ? verifyCurrentUrlQr : null}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col pb-24 sm:pb-8">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-charcoal-950/80 backdrop-blur-xl no-print">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2.5">
              <BrandEmblem className="h-8 w-8" />
              <div>
                <span className="block font-serif text-lg font-bold text-cream-100 leading-none">
                  {settings.restaurantName}
                </span>
                <span className="text-[10px] uppercase tracking-widest text-amber-300/80">
                  QR Dine-In Ordering
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {activeTable ? (
              <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-1.5 text-xs">
                <QrCode className="h-3.5 w-3.5 text-emerald-300" />
                <span className="font-semibold text-cream-100">
                  {activeTable.name} ({activeTable.id}) • Booked
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs">
                <QrCode className="h-3.5 w-3.5 text-amber-300" />
                <span className="font-semibold text-cream-100">Payment &amp; Receipt</span>
              </div>
            )}

            <NavLink
              to="/track"
              className={({ isActive }) =>
                `btn-glass py-1.5 px-3 text-xs ${isActive ? 'border-amber-400/50 text-amber-200' : ''}`
              }
            >
              <Activity className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">Track Order</span>
            </NavLink>

            <NavLink to="/cart" className="btn-primary py-1.5 px-3.5 text-xs">
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Cart ({cartCount})</span>
            </NavLink>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6">
        <div className="mb-4 flex items-center justify-between text-xs text-cream-300/70 no-print">
          <Link to="/" className="inline-flex items-center gap-1.5 hover:text-amber-300 transition">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <div className="flex items-center gap-4">
            {activeTable ? (
              <Link to={`/menu?table=${activeTable.id}`} className="inline-flex items-center gap-1 hover:text-amber-300">
                <UtensilsCrossed className="h-3.5 w-3.5" />
                Menu
              </Link>
            ) : null}
            <Link to="/track" className="hover:text-amber-300">
              Order Status
            </Link>
          </div>
        </div>
        <Outlet />
      </main>

      {cartCount > 0 && activeTable && (
        <div className="fixed bottom-4 left-4 right-4 z-40 sm:hidden no-print">
          <Link
            to="/cart"
            className="flex items-center justify-between rounded-2xl border border-amber-300/40 bg-charcoal-950/90 px-4 py-3 shadow-glow backdrop-blur-xl"
          >
            <div>
              <p className="text-xs font-semibold text-amber-300">
                {cartCount} {cartCount === 1 ? 'item' : 'items'} • {activeTable.name}
              </p>
              <p className="text-sm font-bold text-cream-100">
                Total {formatCurrency(cartTotals.total, settings.currencySymbol)}
              </p>
            </div>
            <span className="btn-primary py-2 px-4 text-xs">View Cart →</span>
          </Link>
        </div>
      )}
    </div>
  );
}
