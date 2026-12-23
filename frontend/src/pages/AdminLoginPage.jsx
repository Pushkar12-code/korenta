import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../api/client';
import BrandLogo from '../components/BrandLogo';

const RESEND_COOLDOWN_SECONDS = 30;

export default function AdminLoginPage() {
  const [step, setStep] = useState('credentials'); // 'credentials' | 'otp'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [otp, setOtp] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const { adminLoginStep1, verifyAdminOtp, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from;

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleCredentialsSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setSubmitting(true);
    try {
      const res = await adminLoginStep1(email.trim(), password);
      if (res?.requires_otp) {
        setStep('otp');
        setOtp('');
        setInfoMessage(res.message || 'OTP sent to admin email');
        setCooldown(RESEND_COOLDOWN_SECONDS);
        return;
      }
      setError('Unexpected response from server. Please try again.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid administrator email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const cleanOtp = otp.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      setError('Please enter the 6-digit OTP sent to your admin email.');
      return;
    }
    setError('');
    setInfoMessage('');
    setSubmitting(true);
    try {
      const user = await verifyAdminOtp(email.trim(), cleanOtp);
      if (user?.role !== 'admin') {
        logout();
        setError('Access denied. Administrator credentials are required.');
        return;
      }
      setPassword('');
      navigate(redirectTo || '/admin', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid or expired OTP code.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || resending) return;
    setError('');
    setInfoMessage('');
    setResending(true);
    try {
      const res = await adminLoginStep1(email.trim(), password);
      setOtp('');
      setInfoMessage(res?.message || 'A new 6-digit OTP has been sent to your admin email.');
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not resend OTP. Please try again.'));
    } finally {
      setResending(false);
    }
  };

  const handleBackToCredentials = () => {
    setStep('credentials');
    setOtp('');
    setError('');
    setInfoMessage('');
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
            {step === 'otp' ? '2FA Step 2' : 'Internal'}
          </span>
        </div>

        <h1 className="text-2xl font-display font-extrabold text-[#0B1120]">
          {step === 'otp' ? 'Verify Admin OTP' : 'Admin Portal'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {step === 'otp'
            ? `Enter the 6-digit code sent to ${email.trim()}. Valid for 5 minutes.`
            : 'Restricted to Korenta Technologies Founder & CHRO accounts.'}
        </p>

        {infoMessage && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-600" />
            <span>{infoMessage}</span>
          </div>
        )}

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {step === 'credentials' ? (
          <form onSubmit={handleCredentialsSubmit} className="mt-6 space-y-4">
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
                  Sending OTP...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Sign In to Admin Panel
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-otp"
                className="block text-sm font-semibold text-[#0B1120] mb-1.5"
              >
                6-Digit OTP Code
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  autoFocus
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="• • • • • •"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-center font-mono text-2xl font-extrabold tracking-[0.35em] text-[#0B1120] placeholder:tracking-[0.25em] placeholder:text-slate-300 focus:border-[#0B1120] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500 text-center">
                Max 5 attempts allowed &bull; Check Inbox or Spam folder
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting || otp.length !== 6}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-60 px-5 py-3 text-sm font-bold text-white transition shadow-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying OTP...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Verify &amp; Open Admin Panel
                </>
              )}
            </button>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={handleBackToCredentials}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0B1120] transition"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={cooldown > 0 || resending}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 disabled:text-slate-400 transition"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
                {resending
                  ? 'Resending...'
                  : cooldown > 0
                    ? `Resend OTP (${cooldown}s)`
                    : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-[11px] text-slate-500">
          Email 2FA + JWT authentication &bull; Authorized personnel only
        </p>
      </div>
    </div>
  );
}
