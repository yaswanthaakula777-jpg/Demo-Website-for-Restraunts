import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { BrandEmblem } from '../assets/brandLogo';
import { GlassCard } from '../components/GlassCard';
import { useRestaurant } from '../context/RestaurantContext';

export function ManagerLoginPage() {
  const { loginManager, settings, backendConnected } = useRestaurant();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await loginManager(identifier, password);
    setLoading(false);
    if (!res.success) {
      setError(res.error);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-5 animate-fade-up">
        <div className="flex items-center justify-between text-xs text-cream-300/75">
          <Link to="/" className="inline-flex items-center gap-1.5 hover:text-amber-300 transition">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Main Website
          </Link>
          <span className="font-mono text-[11px] text-amber-300/80">
            {backendConnected ? 'MongoDB Auth Active' : 'Local Auth Mode'}
          </span>
        </div>

        <GlassCard className="p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="mx-auto flex justify-center">
              <BrandEmblem className="h-12 w-12" />
            </div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-amber-300 font-semibold">
              {settings.restaurantName}
            </p>
            <h1 className="font-serif text-3xl font-bold text-cream-100">
              Manager Portal Login
            </h1>
            <p className="text-xs text-cream-300/75">
              Authorized restaurant managers only. Sign in with your manager credentials.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-cream-300/80 mb-1.5">
                Manager Email or Username
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-cream-300/50 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter manager email or username"
                  className="input-glass pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-cream-300/80 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-cream-300/50 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter manager password"
                  className="input-glass pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-2.5 text-cream-300/60 hover:text-cream-100"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-sm">
              <ShieldCheck className="h-4 w-4" />
              {loading ? 'Verifying Credentials...' : 'Sign In to Manager Dashboard'}
            </button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
