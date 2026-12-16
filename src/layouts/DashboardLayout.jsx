import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Briefcase,
  ClipboardList,
  CreditCard,
  Database,
  Grid,
  Home,
  LogOut,
  Menu,
  QrCode,
  Receipt,
  Settings,
  ShieldAlert,
  X,
} from 'lucide-react';
import { BrandEmblem } from '../assets/brandLogo';
import { NotificationBell } from '../components/NotificationBell';
import { useRestaurant } from '../context/RestaurantContext';
import { ManagerLoginPage } from '../manager/ManagerLoginPage';

const MANAGER_NAV_ITEMS = [
  { label: 'Manager Dashboard', to: '/manager', icon: Briefcase, end: true },
  { label: 'Table Floor (20)', to: '/manager/tables', icon: Grid },
  { label: 'Table QR Codes', to: '/manager/qr-codes', icon: QrCode },
  { label: 'Order Queue', to: '/manager/orders', icon: ClipboardList },
  { label: 'Payment Verification', to: '/manager/payments', icon: CreditCard },
  { label: 'Billing & Invoices', to: '/manager/billing', icon: Receipt },
  { label: 'Settings', to: '/manager/settings', icon: Settings },
];

export function DashboardLayout() {
  const {
    settings,
    backendConnected,
    refreshFromServer,
    isManagerAuthenticated,
    managerSession,
    logoutManager,
    bookedTableId,
  } = useRestaurant();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (isManagerAuthenticated) {
      refreshFromServer(true);
    }
  }, [isManagerAuthenticated, refreshFromServer]);

  if (!isManagerAuthenticated) {
    if (bookedTableId) {
      return (
        <div className="min-h-screen flex items-center justify-center px-4">
          <div className="glass-panel-strong max-w-md w-full p-8 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/40 bg-rose-500/15 text-rose-300">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-cream-100">Access Restricted</h1>
            <p className="text-sm text-cream-300/80">
              Customers cannot enter the Manager Portal. Please continue ordering from your table menu.
            </p>
            <Link to="/menu" className="btn-primary inline-flex text-sm">
              Return to Table Menu
            </Link>
          </div>
        </div>
      );
    }
    return <ManagerLoginPage />;
  }

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
      isActive
        ? 'bg-gradient-to-r from-amber-400/20 to-ember-500/20 text-amber-200 border border-amber-400/35 shadow-sm'
        : 'text-cream-200/75 hover:text-cream-100 hover:bg-white/[0.05] border border-transparent'
    }`;

  return (
    <div className="min-h-screen flex bg-transparent">
      <aside className="hidden lg:flex lg:w-72 lg:flex-col border-r border-white/10 bg-charcoal-950/75 backdrop-blur-2xl p-4 no-print">
        <Link to="/" className="flex items-center gap-3 px-2 py-2 mb-6">
          <BrandEmblem className="h-9 w-9" />
          <div>
            <p className="font-serif text-lg font-bold text-cream-100 leading-tight">Aurum Bistro</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-amber-300/80">Manager Portal</p>
          </div>
        </Link>

        <nav className="flex-1 space-y-1.5">
          {MANAGER_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
                <Icon className="h-4 w-4 text-amber-300/90" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-6 space-y-2 border-t border-white/10 pt-4">
          <Link to="/manager/qr-codes" className="btn-glass w-full py-2 text-xs">
            <QrCode className="h-3.5 w-3.5 text-amber-300" />
            Print / Test Table QRs
          </Link>
          <Link to="/" className="btn-glass w-full py-2 text-xs">
            <Home className="h-3.5 w-3.5" />
            QR Gate / Home
          </Link>
          <button
            type="button"
            onClick={logoutManager}
            className="btn-glass w-full py-2 text-xs border-rose-400/30 text-rose-200 hover:bg-rose-500/15"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout Manager
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative h-full w-72 border-r border-white/10 bg-charcoal-950 p-4 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <Link to="/" className="flex items-center gap-2.5" onClick={() => setSidebarOpen(false)}>
                <BrandEmblem className="h-8 w-8" />
                <span className="font-serif text-lg font-bold text-cream-100">Aurum Bistro</span>
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-cream-200 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1.5 overflow-y-auto">
              {MANAGER_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={navLinkClass}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon className="h-4 w-4 text-amber-300" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="pt-4 border-t border-white/10 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  logoutManager();
                }}
                className="btn-glass w-full py-2 text-xs border-rose-400/30 text-rose-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout Manager
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-white/10 bg-charcoal-950/65 backdrop-blur-xl px-4 sm:px-6 py-3 no-print">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-cream-100"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="hidden sm:block">
                <p className="text-xs text-amber-300/85 font-semibold uppercase tracking-wider">
                  {settings.restaurantName}
                </p>
                <p className="inline-flex items-center gap-1.5 text-xs text-cream-300/70">
                  <Database className={`h-3 w-3 ${backendConnected ? 'text-emerald-400' : 'text-amber-400'}`} />
                  {backendConnected ? 'MongoDB Connected (Live API)' : 'Local Storage Mode'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="hidden sm:flex items-center gap-2 rounded-xl border border-amber-300/25 bg-amber-500/10 px-3 py-1.5 text-xs">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="font-semibold text-cream-100">
                  {managerSession?.name || 'Manager'}
                </span>
              </div>
              <NotificationBell />
              <button
                type="button"
                onClick={logoutManager}
                className="btn-glass py-2 px-3 text-xs border-rose-400/25 text-rose-200 hover:bg-rose-500/15"
                title="Logout Manager"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
