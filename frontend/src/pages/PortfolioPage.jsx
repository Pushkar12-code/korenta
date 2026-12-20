import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Building2,
  Calendar,
  ExternalLink,
  Github,
  GraduationCap,
  Linkedin,
  Loader2,
  MapPin,
  ShieldCheck,
  UserX,
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import BrandLogo from '../components/BrandLogo';
import StatusBadge from '../components/StatusBadge';
import { formatDurationLabel } from '../utils/links';

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + (dateStr.includes('T') ? '' : 'T00:00:00'));
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function PortfolioPage() {
  const { username } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/api/portfolio/${encodeURIComponent(username || '')}`)
      .then(({ data }) => {
        if (active) setProfile(data);
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err, 'Student portfolio not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [username]);

  if (loading) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center bg-[#FAFAFA]">
        <div className="flex items-center gap-3 text-slate-600 font-medium">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
          Loading portfolio...
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center px-4 bg-[#FAFAFA]">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-card">
          <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center">
            <UserX className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-display font-bold text-[#0B1120]">Portfolio Not Found</h1>
          <p className="mt-2 text-sm text-slate-600">{error || 'This portfolio link is invalid.'}</p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0B1120] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#059669] transition"
          >
            Back to CodeMint
          </Link>
        </div>
      </div>
    );
  }

  const initials = (profile.name || 'CM')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAFAFA] bg-dot-matrix pb-20">
      {/* Obsidian Profile Header */}
      <section className="bg-[#0B1120] text-white border-b border-slate-800 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-10 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.24)_0%,transparent_70%)] blur-2xl"
        />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-5">
              <div className="h-18 w-18 sm:h-20 sm:w-20 h-16 w-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-[#0B1120] font-display font-extrabold text-2xl flex items-center justify-center shrink-0 shadow-lg">
                {initials}
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight">
                    {profile.name}
                  </h1>
                  {profile.has_verified_cert && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Verified Intern
                    </span>
                  )}
                </div>
                <p className="text-xs font-mono text-emerald-400">@{profile.username}</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-300 pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="h-4 w-4 text-slate-400" />
                    {profile.college_name}
                  </span>
                  {profile.degree_branch && (
                    <span className="inline-flex items-center gap-1.5">
                      <GraduationCap className="h-4 w-4 text-cyan-400" />
                      {profile.degree_branch}
                      {profile.year_semester ? ` · ${profile.year_semester}` : ''}
                    </span>
                  )}
                  {profile.city_state && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      {profile.city_state}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {profile.github_url && (
                <a
                  href={profile.github_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 px-3.5 py-2 text-xs font-semibold text-white transition"
                >
                  <Github className="h-4 w-4" />
                  GitHub
                </a>
              )}
              {profile.linkedin_url && (
                <a
                  href={profile.linkedin_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A66C2] hover:bg-[#004182] px-3.5 py-2 text-xs font-semibold text-white transition"
                >
                  <Linkedin className="h-4 w-4" />
                  LinkedIn
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Internship Proof Cards */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-display font-bold text-[#0B1120]">
            Verified Internships &amp; Proof of Work
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            {profile.enrollments.length} Track{profile.enrollments.length === 1 ? '' : 's'}
          </span>
        </div>

        {profile.enrollments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            No completed or active internships published yet.
          </div>
        ) : (
          profile.enrollments.map((enr) => (
            <article
              key={enr.enrollment_id}
              className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-card space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={enr.status} compact />
                    <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      {enr.category}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {enr.enrollment_id}
                    </span>
                  </div>
                  <h3 className="text-xl font-display font-extrabold text-[#0B1120]">
                    {enr.domain_title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                      {formatDate(enr.start_date)} → {formatDate(enr.end_date)}
                    </span>
                    <span>{formatDurationLabel(enr.duration_days)}</span>
                    <span>{enr.task_count} Milestone Tasks</span>
                  </div>
                </div>

                {enr.certificate_id && (
                  <div className="sm:text-right shrink-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                      Verified Certificate
                    </p>
                    <p className="font-mono text-base font-extrabold text-[#0B1120]">
                      {enr.certificate_id}
                    </p>
                    <Link
                      to={`/verify?id=${encodeURIComponent(enr.certificate_id)}`}
                      className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verify Authenticity
                    </Link>
                  </div>
                )}
              </div>

              {(enr.github_url || enr.demo_url) && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Submitted Project Proof (All 5 Tasks)
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {enr.github_url && (
                      <a
                        href={enr.github_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1120] hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-bold transition"
                      >
                        <Github className="h-4 w-4" />
                        GitHub Repository
                        <ExternalLink className="h-3 w-3 opacity-70" />
                      </a>
                    )}
                    {enr.demo_url && (
                      <a
                        href={enr.demo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-bold transition"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Live Demo / Drive
                      </a>
                    )}
                    {enr.linkedin_add_url && (
                      <a
                        href={enr.linkedin_add_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A66C2] hover:bg-[#004182] text-white px-3.5 py-2 text-xs font-bold transition"
                      >
                        <Linkedin className="h-4 w-4" />
                        Add to LinkedIn
                      </a>
                    )}
                  </div>
                  {enr.submission_notes && (
                    <p className="text-xs text-slate-600 leading-relaxed">{enr.submission_notes}</p>
                  )}
                </div>
              )}
            </article>
          ))
        )}

        {/* Built with CodeMint footer CTA */}
        <div className="pt-8">
          <div className="rounded-2xl bg-[#0B1120] border border-slate-800 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white">
            <div className="space-y-1.5">
              <BrandLogo dark size="sm" />
              <p className="text-xs text-slate-400">
                Built with <strong className="text-white">CodeMint Technologies</strong> — Free
                virtual internships with verified proof-of-work portfolios.
              </p>
            </div>
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-5 py-2.5 text-xs font-bold text-[#0B1120] transition shrink-0"
            >
              <Award className="h-4 w-4" />
              Build Your Proof Free
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
