import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../api/client';
import BrandLogo from '../components/BrandLogo';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      if (user?.role !== 'admin') {
        logout();
        setError('Access denied. Administrator credentials are required.');
        return;
      }
      navigate(redirectTo || '/admin', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid administrator email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#0B1120] relative overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute -top-32 left-1/2 -translate-x-1/2 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none"
      />
      <div className="relative w-full max-w-md bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 shadow-2xl">
        <div className="flex items-center justify-between gap-3 mb-6">
          <BrandLogo />
          <span className="inline-flex items-center gap-1 rounded-full bg-[#0B1120] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
            <ShieldCheck className="h-3 w-3" />
            Internal
          </span>
        </div>

        <h1 className="text-2xl font-display font-extrabold text-[#0B1120]">
          Admin Portal
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Restricted to Korenta Technologies Founder &amp; CHRO accounts.
        </p>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-sm font-semibold text-[#0B1120] mb-1.5"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter admin email"
                className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-[#0B1120] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-sm font-semibold text-[#0B1120] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl border border-slate-300 pl-10 pr-11 py-2.5 text-sm focus:border-[#0B1120] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1120]"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1120] hover:bg-[#059669] disabled:opacity-60 px-5 py-3 text-sm font-bold text-white transition shadow-sm"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                Sign In to Admin Panel
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-[11px] text-slate-500">
          JWT-secured authentication &bull; Authorized personnel only
        </p>
      </div>
    </div>
  );
}
