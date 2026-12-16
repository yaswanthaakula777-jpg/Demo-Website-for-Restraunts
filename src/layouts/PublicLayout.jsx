import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { QrCode } from 'lucide-react';
import { BrandEmblem } from '../assets/brandLogo';
import { QrGateScreen } from '../components/QrGateScreen';
import { useRestaurant } from '../context/RestaurantContext';

export function PublicLayout() {
  const { settings, tables, bookedTableId } = useRestaurant();

  if (!bookedTableId) {
    return <QrGateScreen />;
  }

  const activeTable = tables.find((t) => t.id === bookedTableId);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-charcoal-950/75 backdrop-blur-xl no-print">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 py-3.5">
          <Link to="/" className="flex items-center gap-3">
            <BrandEmblem className="h-9 w-9" />
            <div>
              <span className="block font-serif text-xl font-bold tracking-tight text-cream-100 leading-none">
                {settings.restaurantName}
              </span>
              <span className="text-[11px] uppercase tracking-[0.2em] text-amber-300/80">
                {activeTable ? `${activeTable.name} • QR Active` : 'Smart QR Table Dining'}
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-cream-200/80">
            <Link to="/menu" className="hover:text-amber-300 transition">
              Digital Menu
            </Link>
            <Link to="/cart" className="hover:text-amber-300 transition">
              Cart
            </Link>
            <Link to="/track" className="hover:text-amber-300 transition">
              Track Order
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/menu" className="btn-primary py-2 px-4 text-xs sm:text-sm">
              <QrCode className="h-3.5 w-3.5" />
              Open {activeTable?.name || 'Menu'}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-white/10 bg-charcoal-950/80 py-8 px-4 sm:px-6 no-print">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 text-xs text-cream-300/65">
          <p>
            © {new Date().getFullYear()} {settings.restaurantName} • {settings.address}
          </p>
          <div className="flex items-center gap-4">
            <Link to="/menu" className="hover:text-amber-300 transition">
              Digital Menu
            </Link>
            <Link to="/track" className="hover:text-amber-300 transition">
              Track Order
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
