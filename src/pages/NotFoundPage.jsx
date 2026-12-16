import React from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';

export function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <GlassCard className="max-w-md w-full p-8 text-center space-y-4">
        <p className="font-mono text-5xl font-bold gold-gradient-text">404</p>
        <h1 className="font-serif text-2xl font-bold text-cream-100">Page Not Found</h1>
        <p className="text-sm text-cream-300/75">
          The table or route you requested does not exist.
        </p>
        <Link to="/" className="btn-primary inline-flex text-sm">
          <Home className="h-4 w-4" />
          Return Home
        </Link>
      </GlassCard>
    </div>
  );
}
