'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, Lock, Mail, User, ShieldCheck, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { API_BASE_URL } from '@/lib/api';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [role, setRole] = useState('Developer');
  const [consentGiven, setConsentGiven] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || password.length < 6) {
      setError('Full name and email are required. Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (!consentGiven) {
      setError('You must provide explicit consent to the Privacy Policy and Data Processing Terms to create an account.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          consent_given: consentGiven,
          consent_version: 'v1.0',
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || 'Registration failed. Please check your details.');
      }

      setSuccess(true);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-[calc(100vh-76px)] flex items-center justify-center px-4 py-12 bg-bgbase animate-fade-in relative selection:bg-secondary/20">
        <div className="card-premium max-w-md w-full p-8 sm:p-10 text-center rounded-2xl border border-bordercolor bg-surface shadow-xl shadow-primary/5">
          <div className="w-16 h-16 bg-success/10 text-success rounded-2xl flex items-center justify-center mx-auto mb-6 border border-success/20">
            <CheckCircle2 size={36} className="stroke-[2.5]" />
          </div>
          <h2 className="font-display text-2xl font-bold text-primary mb-3 tracking-tight">
            Account Created Successfully!
          </h2>
          <p className="text-textmuted mb-8 text-sm leading-relaxed">
            Your workspace has been provisioned. You can now sign in to begin mapping your codebases.
          </p>
          <Link
            href="/login"
            className="w-full btn-primary py-3 rounded-xl font-heading font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
          >
            Proceed to Sign In
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-76px)] flex items-center justify-center px-4 py-12 bg-bgbase animate-fade-in relative selection:bg-secondary/20">
      {/* Ambient background blur */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[10%] left-[20%] w-[450px] h-[450px] rounded-full bg-primary/5 blur-[120px] dark:bg-primary/10" />
        <div className="absolute bottom-[10%] right-[20%] w-[450px] h-[450px] rounded-full bg-secondary/5 blur-[120px] dark:bg-secondary/10" />
      </div>

      <div className="card-premium max-w-md w-full p-8 sm:p-10 relative z-10 rounded-2xl border border-bordercolor bg-surface shadow-xl shadow-primary/5">
        <div className="flex justify-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-secondary/10 text-secondary flex items-center justify-center border border-secondary/20 shadow-inner">
            <ShieldCheck size={24} className="stroke-[2.2]" />
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold text-center mb-2 text-primary tracking-tight">
          Create Account
        </h1>
        <p className="text-center text-textmuted mb-8 text-sm">
          Join CodeAtlas to analyze and map your repositories
        </p>

        {error && (
          <div className="flex items-center gap-2.5 bg-error/10 text-error p-3.5 rounded-xl mb-6 text-sm font-medium border border-error/20 animate-fade-in" role="alert">
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-textmuted mb-1.5" htmlFor="register-name">
              Full Name
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-textmuted" size={17} />
              <input
                id="register-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-bordercolor focus:ring-2 focus:ring-primary focus:border-primary outline-none transition bg-bgbase text-primary placeholder:text-textmuted/60 text-sm"
                placeholder="Jane Developer"
                disabled={loading}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-textmuted mb-1.5" htmlFor="register-email">
              Work Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-textmuted" size={17} />
              <input
                id="register-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-bordercolor focus:ring-2 focus:ring-primary focus:border-primary outline-none transition bg-bgbase text-primary placeholder:text-textmuted/60 text-sm"
                placeholder="jane@company.com"
                disabled={loading}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-textmuted mb-1.5" htmlFor="register-password">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-textmuted" size={15} />
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-8 pr-8 py-2.5 rounded-xl border border-bordercolor focus:ring-2 focus:ring-primary focus:border-primary outline-none transition bg-bgbase text-primary placeholder:text-textmuted/60 text-xs"
                  placeholder="Min 6 chars"
                  disabled={loading}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-textmuted hover:text-primary transition-colors focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-textmuted mb-1.5" htmlFor="register-confirm-password">
                Confirm
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-textmuted" size={15} />
                <input
                  id="register-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-8 pr-8 py-2.5 rounded-xl border border-bordercolor focus:ring-2 focus:ring-primary focus:border-primary outline-none transition bg-bgbase text-primary placeholder:text-textmuted/60 text-xs"
                  placeholder="Repeat password"
                  disabled={loading}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-textmuted hover:text-primary transition-colors focus:outline-none"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-textmuted mb-1.5" htmlFor="register-role">
              Primary Role
            </label>
            <select
              id="register-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-bordercolor focus:ring-2 focus:ring-primary focus:border-primary outline-none transition bg-bgbase text-primary text-sm font-medium"
              disabled={loading}
            >
              <option value="Developer">Developer / Staff Engineer</option>
              <option value="Organization Owner">Organization Owner / VP Eng</option>
              <option value="Admin">System Administrator</option>
              <option value="Viewer">Read-Only Viewer</option>
            </select>
          </div>

          <div className="flex items-start gap-3 pt-2">
            <input
              id="consent"
              type="checkbox"
              checked={consentGiven}
              onChange={(e) => setConsentGiven(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-bordercolor text-primary focus:ring-primary cursor-pointer accent-primary"
              disabled={loading}
              required
            />
            <label htmlFor="consent" className="text-xs text-textmuted leading-relaxed cursor-pointer select-none">
              I agree to the processing of repository code and telemetry under the{' '}
              <span className="text-primary font-semibold hover:underline">Privacy Policy</span>{' '}
              (aligned with India DPDP Act 2023 & GDPR).
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-3 rounded-xl font-heading font-bold text-sm tracking-wide mt-2 flex items-center justify-center gap-2 shadow-lg shadow-primary/20 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-60 disabled:hover:scale-100"
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Creating Account...
              </span>
            ) : (
              <>
                Create Free Account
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
          Sign Up with Google
        </a>

        <p className="mt-8 text-center text-xs text-textmuted">
          Already have an account?{' '}
          <Link href="/login" className="text-secondary font-semibold hover:underline transition">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
