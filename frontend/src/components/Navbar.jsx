import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, LayoutDashboard, ShieldCheck, ArrowRight } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleHomeClick = () => {
    setMobileOpen(false);
    if (location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-emerald-600 font-semibold' : 'text-slate-600 hover:text-[#0B1120]'
    }`;

  return (
    <header
      className={`no-print sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-white/85 backdrop-blur-xl border-b border-slate-200/80 shadow-[0_8px_30px_-20px_rgba(11,17,32,0.16)]'
          : 'bg-[#FAFAFA]/85 backdrop-blur-md border-b border-slate-200/60'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" onClick={() => setMobileOpen(false)} className="shrink-0">
          <BrandLogo />
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center gap-7">
          <NavLink to="/" end onClick={handleHomeClick} className={navLinkClass}>
            Home
          </NavLink>
          <a href="/#domains" className="text-sm font-medium text-slate-600 hover:text-[#0B1120] transition-colors">
            Domains
          </a>
          <a href="/#how-it-works" className="text-sm font-medium text-slate-600 hover:text-[#0B1120] transition-colors">
            How It Works
          </a>
          <NavLink to="/verify" className={navLinkClass}>
            Verify Certificate
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            Contact Us
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/workspace" className={navLinkClass}>
              Workspace
            </NavLink>
          )}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 text-sm font-semibold transition-colors ${
                  isActive ? 'text-emerald-600' : 'text-[#0B1120] hover:text-emerald-600'
                }`
              }
            >
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              Admin
            </NavLink>
          )}
        </nav>

        {/* Desktop actions */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <div className="flex items-center gap-2 pr-2 border-r border-slate-200">
                <div className="h-8 w-8 rounded-full bg-[#0B1120] text-emerald-400 text-xs font-extrabold flex items-center justify-center">
                  {user.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-[#0B1120] max-w-[120px] truncate">
                    {user.name}
                  </p>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                    {isAdmin ? 'Admin' : 'Intern'}
                  </p>
                </div>
              </div>
              <Link
                to={isAdmin ? '/admin' : '/workspace'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] px-4 py-2 text-xs font-bold text-white transition shadow-sm"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                {isAdmin ? 'Admin Panel' : 'Workspace'}
              </Link>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-semibold text-[#0B1120] hover:bg-slate-100 transition"
              >
                Log in
              </Link>
              <Link
                to="/apply"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1120] hover:bg-[#059669] px-4 py-2 text-xs font-bold text-white transition shadow-sm"
              >
                Apply Now
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile header actions: Apply Now always visible next to hamburger menu */}
        <div className="md:hidden flex items-center gap-2 shrink-0">
          {!isAuthenticated && (
            <Link
              to="/apply"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#0B1120] hover:bg-[#059669] px-3 py-2 text-xs font-bold text-white transition shadow-sm whitespace-nowrap"
            >
              Apply Now
              <ArrowRight className="h-3.5 w-3.5 text-emerald-400" />
            </Link>
          )}
          <button
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center h-10 w-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 transition"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white/95 backdrop-blur-xl px-4 py-4 space-y-1.5 shadow-lg">
          <NavLink
            to="/"
            end
            onClick={handleHomeClick}
            className={({ isActive }) =>
              `block rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive
                  ? 'bg-emerald-50 font-semibold text-emerald-700'
                  : 'font-medium text-slate-700 hover:bg-slate-100'
              }`
            }
          >
            Home
          </NavLink>
          <a
            href="/#domains"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Domains
          </a>
          <a
            href="/#how-it-works"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            How It Works
          </a>
          <Link
            to="/verify"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Verify Certificate
          </Link>
          <Link
            to="/contact"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Contact Us
          </Link>
          {isAuthenticated && (
            <Link
              to="/workspace"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Student Workspace
            </Link>
          )}
          {isAdmin && (
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              Admin Panel
            </Link>
          )}

          <div className="pt-3 border-t border-slate-200 flex flex-col gap-2">
            {isAuthenticated ? (
              <button
                onClick={handleLogout}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700"
              >
                <LogOut className="h-4 w-4" />
                Sign out ({user.name})
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-[#0B1120] hover:bg-slate-50 transition"
              >
                Log in
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
