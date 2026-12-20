import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  LogIn,
  Mail,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../api/client';
import BrandLogo from '../components/BrandLogo';

export default function LoginPage() {
  const [mode, setMode] = useState('student'); // 'student' | 'admin'
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, studentLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'student') {
        await studentLogin(email, mobileNumber);
        navigate(redirectTo || '/workspace', { replace: true });
      } else {
        const user = await login(email, password);
        if (redirectTo) {
          navigate(redirectTo, { replace: true });
        } else if (user.role === 'admin') {
          navigate('/admin', { replace: true });
        } else {
          navigate('/workspace', { replace: true });
        }
      }
    } catch (err) {
      setError(
        extractErrorMessage(
          err,
          mode === 'student'
            ? 'Invalid email or 10-digit mobile number.'
            : 'Invalid email or password.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fillStudentDemo = () => {
    setMode('student');
    setEmail('aarav.mehta@example.edu');
    setMobileNumber('9876543210');
    setError('');
  };

  const fillAdminDemo = () => {
    setMode('admin');
    setEmail('admin@codemint.in');
    setPassword('admin123');
    setError('');
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#FAFAFA] bg-dot-matrix">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 bg-white rounded-3xl border border-neutral-200 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.14)] overflow-hidden">
        {/* Left Brand Panel */}
        <div className="hidden lg:flex flex-col justify-between bg-[#0A0A0A] text-white p-10 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-[#10B981]/20 blur-3xl pointer-events-none"
          />
          <div className="relative">
            <BrandLogo dark showTagline size="lg" />
            <h2 className="mt-10 text-3xl font-display font-extrabold leading-tight">
              {mode === 'student'
                ? 'Simple, passwordless student access.'
                : 'Founder & CEO Admin Console.'}
            </h2>
            <p className="mt-4 text-sm text-neutral-300 leading-relaxed">
              {mode === 'student'
                ? 'No password to remember! Log in anytime using the Email Address and 10-digit Mobile Number you registered with.'
                : 'Secured with Email + Password authentication for reviewing LinkedIn proofs, 5-task submissions, and issuing verified certificates.'}
            </p>
          </div>

          <div className="relative space-y-3 pt-8 border-t border-neutral-800">
            <div className="flex items-center gap-2.5 text-sm text-neutral-300">
              <ShieldCheck className="h-4 w-4 text-[#10B981] shrink-0" />
              JWT-secured session
            </div>
            <p className="text-xs text-neutral-400">
              Need help? Email{' '}
              <a href="mailto:support@codemint.in" className="text-[#10B981] hover:underline">
                support@codemint.in
              </a>
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 sm:p-10">
          <div className="lg:hidden mb-6">
            <BrandLogo />
          </div>

          {/* Segmented Toggle: Student (default) vs Admin */}
          <div className="inline-flex w-full rounded-full bg-neutral-100 p-1 border border-neutral-200 mb-6">
            <button
              type="button"
              onClick={() => switchMode('student')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-extrabold transition ${
                mode === 'student'
                  ? 'bg-[#0A0A0A] text-white shadow-sm'
                  : 'text-neutral-600 hover:text-[#0A0A0A]'
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              Student Login
            </button>
            <button
              type="button"
              onClick={() => switchMode('admin')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-extrabold transition ${
                mode === 'admin'
                  ? 'bg-[#0A0A0A] text-white shadow-sm'
                  : 'text-neutral-600 hover:text-[#0A0A0A]'
              }`}
            >
              <ShieldCheck className="h-4 w-4 text-[#10B981]" />
              Admin Login
            </button>
          </div>

          <h1 className="text-2xl font-display font-extrabold text-[#0A0A0A]">
            {mode === 'student' ? 'Open your Student Workspace' : 'Admin Sign In'}
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            {mode === 'student' ? (
              <>
                New to CodeMint?{' '}
                <Link to="/register" className="font-bold text-[#0A0A0A] underline decoration-[#10B981] decoration-2 underline-offset-2">
                  Apply for free
                </Link>
              </>
            ) : (
              'Restricted to CodeMint Technologies administrators.'
            )}
          </p>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#0A0A0A] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={mode === 'student' ? 'you@college.edu' : 'admin@codemint.in'}
                  className="w-full rounded-xl border border-neutral-300 pl-10 pr-4 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50"
                />
              </div>
            </div>

            {mode === 'student' ? (
              <div>
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-1.5">
                  Registered Mobile Number
                </label>
                <div className="relative">
                  <Phone className="h-4 w-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    inputMode="numeric"
                    maxLength={14}
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full rounded-xl border border-neutral-300 pl-10 pr-4 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50"
                  />
                </div>
                <p className="mt-1 text-[11px] text-neutral-500">
                  No password needed — enter the 10-digit number from your application.
                </p>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-1.5">
                  Admin Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 pr-11 text-sm focus:border-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-[#0A0A0A]"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-60 px-5 py-3 text-sm font-bold text-white transition shadow-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  {mode === 'student' ? 'Sign In to Workspace' : 'Sign In to Admin Panel'}
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Access */}
          <div className="mt-7 rounded-2xl bg-neutral-50 border border-neutral-200 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-2.5">
              Quick Demo Access
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={fillStudentDemo}
                className="rounded-full bg-white border border-neutral-300 text-[#0A0A0A] px-3 py-1.5 text-xs font-semibold hover:border-[#0A0A0A] transition"
              >
                Demo Student (Email + Mobile)
              </button>
              <button
                type="button"
                onClick={fillAdminDemo}
                className="rounded-full bg-[#0A0A0A] text-white px-3 py-1.5 text-xs font-semibold hover:bg-neutral-800 transition"
              >
                Admin (admin@codemint.in)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
