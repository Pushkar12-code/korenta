import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600 font-medium">
          <Loader2 className="h-5 w-5 animate-spin text-electric" />
          Loading CodeMint...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={requireAdmin ? '/admin-portal' : '/login'}
        state={{ from: location.pathname + location.search }}
        replace
      />
    );
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-card">
          <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-navy">Admin Access Required</h2>
          <p className="mt-2 text-sm text-slate-600">
            This page is restricted to CodeMint Technologies Founder &amp; CEO / Administrator accounts.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              to="/workspace"
              className="inline-flex items-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-light transition"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Workspace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
