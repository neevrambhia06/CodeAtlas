'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Lock, Mail, ArrowRight, AlertCircle, Shield } from 'lucide-react';
import { API_BASE_URL } from '@/lib/api';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || 'Login failed. Please check your credentials.');
      }

      const data = await res.json();
      localStorage.setItem('role', data.role || 'Developer');
      localStorage.setItem('name', data.name || email.split('@')[0]);
      localStorage.setItem('email', data.email || email);
      if (data.organization_id) {
        localStorage.setItem('organization_id', data.organization_id);
      }
      router.push('/dashboard');
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-76px)] flex items-center justify-center px-4 py-12 bg-bgbase animate-fade-in relative selection:bg-secondary/20">
      {/* Ambient background blur */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[15%] left-[20%] w-[450px] h-[450px] rounded-full bg-primary/5 blur-[120px] dark:bg-primary/10" />
        <div className="absolute bottom-[15%] right-[20%] w-[450px] h-[450px] rounded-full bg-secondary/5 blur-[120px] dark:bg-secondary/10" />
      </div>

      <div className="card-premium max-w-md w-full p-8 sm:p-10 relative z-10 rounded-2xl border border-bordercolor bg-surface shadow-xl shadow-primary/5">
        <div className="flex justify-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shadow-inner">
            <Shield size={24} className="stroke-[2.2]" />
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold text-center mb-2 text-primary tracking-tight">
          Welcome Back
        </h1>
        <p className="text-center text-textmuted mb-8 text-sm">
          Sign in to your CodeAtlas intelligence workspace
        </p>

        {error && (
          <div className="flex items-center gap-2.5 bg-error/10 text-error p-3.5 rounded-xl mb-6 text-sm font-medium border border-error/20 animate-fade-in" role="alert">
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-textmuted mb-1.5" htmlFor="login-email">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-textmuted" size={17} />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-bordercolor focus:ring-2 focus:ring-primary focus:border-primary outline-none transition bg-bgbase text-primary placeholder:text-textmuted/60 text-sm"
                placeholder="developer@acme.com"
                disabled={loading}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-textmuted" htmlFor="login-password">
                Password
              </label>
              <span className="text-xs text-secondary hover:underline cursor-pointer">
                Forgot password?
              </span>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-textmuted" size={17} />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-bordercolor focus:ring-2 focus:ring-primary focus:border-primary outline-none transition bg-bgbase text-primary placeholder:text-textmuted/60 text-sm"
                placeholder="••••••••"
                disabled={loading}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-textmuted hover:text-primary transition-colors focus:outline-none"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-3 rounded-xl font-heading font-bold text-sm tracking-wide mt-2 flex items-center justify-center gap-2 shadow-lg shadow-primary/20 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-60 disabled:hover:scale-100"
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Signing In...
              </span>
            ) : (
              <>
                Sign In to Dashboard
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <div className="my-6 flex items-center before:mt-0.5 before:flex-1 before:border-t before:border-bordercolor after:mt-0.5 after:flex-1 after:border-t after:border-bordercolor">
          <p className="mx-4 text-center text-xs uppercase tracking-wider text-textmuted font-bold">OR</p>
        </div>

        <a
          href={`${API_BASE_URL}/auth/google/login`}
          className="w-full flex items-center justify-center gap-3 bg-surface hover:bg-bgbase text-primary font-heading font-semibold py-2.5 px-4 border border-bordercolor rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-sm transition-all hover:border-textmuted/40"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Continue with Google
        </a>

        <p className="mt-8 text-center text-xs text-textmuted">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="text-secondary font-semibold hover:underline transition">
            Register now
          </Link>
        </p>
      </div>
    </div>
  );
}
