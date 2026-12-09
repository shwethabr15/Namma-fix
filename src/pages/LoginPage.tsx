import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, ShieldAlert } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { getHomeRouteForRole } from '../components/ProtectedRoute';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, extractErrorMessage } from '../services/api';

interface BootstrapStatus {
  hasAdmin: boolean;
  isDevMode: boolean;
}

export function LoginPage() {
  const { user, login, bootstrapAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bootstrap, setBootstrap] = useState<BootstrapStatus | null>(null);
  const [showAdminSetup, setShowAdminSetup] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [adminPhone, setAdminPhone] = useState('');

  useEffect(() => {
    if (user) {
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from || getHomeRouteForRole(user.role), { replace: true });
    }
  }, [user, navigate, location.state]);

  useEffect(() => {
    api
      .get<BootstrapStatus>('/auth/bootstrap-status')
      .then((res) => setBootstrap(res.data))
      .catch(() => setBootstrap(null));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password);
      showToast(`Signed in as ${loggedIn.name}`, 'success');
      navigate(getHomeRouteForRole(loggedIn.role), { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid credentials. Please verify and try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleBootstrapAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const admin = await bootstrapAdmin({
        name: adminName.trim(),
        email: email.trim(),
        password,
        phone: adminPhone.trim(),
      });
      showToast(`Administrator workspace initialized for ${admin.name}`, 'success');
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not initialize administrator account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8FC] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between gap-8">
        <Link to="/">
          <BrandLogo variant="light" />
        </Link>
        <div className="flex items-center gap-6 text-sm font-medium text-slate-600">
          <Link to="/" className="hover:text-[#0B1F3A] whitespace-nowrap">
            Home
          </Link>
          <Link
            to="/register"
            className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
          >
            Citizen Sign Up
          </Link>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-display font-bold text-[#0B1F3A]">
              {showAdminSetup ? 'Initialize Administrator' : 'Sign In to NammaFix'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              {showAdminSetup
                ? 'Set up the primary administrator account for this fresh database instance.'
                : 'Access your Citizen, Government Official, or Administrator workspace.'}
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {showAdminSetup ? (
            <form onSubmit={handleBootstrapAdmin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Administrator Full Name
                </label>
                <input
                  type="text"
                  required
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  placeholder="e.g. Dr. Kavitha Rao"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Official Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@nammafix.in"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={adminPhone}
                  onChange={(e) => setAdminPhone(e.target.value)}
                  placeholder="+91 98450 00000"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Strong Password (min 8 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create administrator password"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 bg-[#0B1F3A] hover:bg-slate-900 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
              >
                {submitting ? 'Creating Admin...' : 'Claim Administrator Workspace'}
              </button>
              <button
                type="button"
                onClick={() => setShowAdminSetup(false)}
                className="w-full py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Back to Standard Login
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#0B1F3A] hover:bg-slate-900 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
              >
                <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {bootstrap && !bootstrap.hasAdmin && !showAdminSetup && (
            <div className="mt-5 pt-4 border-t border-slate-200 text-center">
              <button
                type="button"
                onClick={() => setShowAdminSetup(true)}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                First-time setup: Initialize Primary Administrator Account
              </button>
            </div>
          )}

          {bootstrap?.isDevMode && (
            <div className="mt-6 pt-5 border-t border-slate-200 text-xs text-slate-600 space-y-2">
              <p className="font-semibold text-slate-800">Development Seeded Accounts</p>
              <div className="space-y-1 font-mono text-[11px]">
                <p>Citizen: citizen@nammafix.in</p>
                <p>Official: roads.official@nammafix.in</p>
                <p>Admin: admin@nammafix.in</p>
              </div>
              <p className="text-[11px] text-slate-500">
                Use the password configured in <span className="font-mono">DEMO_USER_PASSWORD</span>{' '}
                (documented in <span className="font-mono">README.md</span>) or register a new
                citizen account.
              </p>
            </div>
          )}

          <p className="mt-6 text-center text-sm text-slate-600">
            New Bengaluru resident?{' '}
            <Link to="/register" className="font-semibold text-emerald-700 hover:text-emerald-800">
              Create a citizen account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
