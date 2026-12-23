import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  Eye,
  FileDown,
  GraduationCap,
  Loader2,
  MailCheck,
  Share2,
  User,
} from 'lucide-react';
import api, { downloadPdf, extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SampleCredentialsModal from '../components/SampleCredentialsModal';

const REFERRAL_OPTIONS = [
  'LinkedIn',
  'WhatsApp',
  'College Friend',
  'Instagram',
  'Other',
];

const GENDER_OPTIONS = ['Male', 'Female', 'Non-Binary', 'Prefer not to say'];

export default function RegisterPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { applyInternship } = useAuth();

  // Extract optional ?domain=...&duration=... passed via location.state.from or query
  const targetFrom = location.state?.from || '';
  const queryParams = new URLSearchParams(
    location.search || (targetFrom.includes('?') ? targetFrom.split('?')[1] : '')
  );
  const preselectSlug = queryParams.get('domain') || '';
  const preselectDuration = Number(queryParams.get('duration')) === 90 ? 90 : 30;
  const referralFromUrl = (queryParams.get('ref') || '').trim().toUpperCase();

  const [domains, setDomains] = useState([]);
  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile_number: '',
    gender: '',
    college_name: '',
    degree_branch: '',
    year_semester: '',
    city_state: '',
    domain_id: '',
    duration_days: preselectDuration,
    linkedin_url: '',
    github_url: '',
    referral_source: referralFromUrl ? 'College Friend' : 'LinkedIn',
    referred_by: referralFromUrl,
  });

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null); // { user, enrollment, email_status }
  const [downloading, setDownloading] = useState(false);
  const [sampleModalOpen, setSampleModalOpen] = useState(false);

  useEffect(() => {
    api
      .get('/api/domains')
      .then(({ data }) => {
        const list = data || [];
        setDomains(list);
        if (list.length > 0) {
          const matched = preselectSlug
            ? list.find((d) => d.slug === preselectSlug)
            : list[0];
          setForm((prev) => ({
            ...prev,
            domain_id: String((matched || list[0]).id),
          }));
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const digits = form.mobile_number.replace(/\D/g, '');
    const normalizedDigits =
      digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
    if (normalizedDigits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!form.domain_id) {
      setError('Please select an internship domain.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        mobile_number: normalizedDigits,
        domain_id: Number(form.domain_id),
        duration_days: Number(form.duration_days),
        linkedin_url: form.linkedin_url.trim() || null,
        github_url: form.github_url.trim() || null,
        referred_by: form.referred_by?.trim() || null,
      };
      const data = await applyInternship(payload);
      setResult(data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not submit your application. Please check all fields.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadOffer = async () => {
    if (!result?.enrollment) return;
    setDownloading(true);
    try {
      await downloadPdf(
        `/api/enrollments/${result.enrollment.id}/offer-letter`,
        `Korenta_Offer_Letter_${result.enrollment.enrollment_id}.pdf`
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not download Offer Letter PDF.'));
    } finally {
      setDownloading(false);
    }
  };

  // ================= AUTO-APPROVED SUCCESS SCREEN =================
  if (result) {
    const enr = result.enrollment;
    const durationLabel =
      enr.duration_days === 90 ? '3 Months (90 Days)' : '1 Month (30 Days)';
    const sentViaSmtp = result.email_status?.sent === true;

    return (
      <div className="min-h-[calc(100vh-4rem)] bg-white bg-grid-light py-14 px-4">
        <div className="max-w-2xl mx-auto bg-white rounded-3xl border-2 border-emerald-400/50 shadow-[0_24px_60px_-24px_rgba(16,185,129,0.28)] overflow-hidden">
          <div className="bg-[#0A0A0A] text-white px-7 py-8 sm:px-10 text-center relative overflow-hidden">
            <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-[#10B981] text-[#0A0A0A] flex items-center justify-center shadow-lg">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Auto-Approved &amp; Confirmed
            </span>
            <h1 className="mt-3 text-2xl sm:text-3xl font-display font-extrabold">
              Congratulations, {result.user.name.split(' ')[0]}!
            </h1>
            <p className="mt-2 text-sm text-neutral-300">
              Your virtual internship in{' '}
              <strong className="text-[#10B981]">{enr.domain.title}</strong> is active immediately —
              no waiting for admin approval.
            </p>
          </div>

          <div className="p-7 sm:p-10 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-neutral-50 border border-neutral-200 p-5 text-sm">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Reference ID
                </p>
                <p className="mt-0.5 font-mono font-extrabold text-[#0A0A0A]">
                  {enr.enrollment_id}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Duration
                </p>
                <p className="mt-0.5 font-bold text-[#0A0A0A]">{durationLabel}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Domain
                </p>
                <p className="mt-0.5 font-bold text-[#0A0A0A]">{enr.domain.title}</p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Future Student Login
                </p>
                <p className="mt-0.5 text-xs font-semibold text-neutral-700">
                  {result.user.email} + {result.user.mobile_number}
                </p>
              </div>
            </div>

            <div
              className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs sm:text-sm ${
                sentViaSmtp
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-emerald-50 border-amber-300 text-amber-900'
              }`}
            >
              <MailCheck className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                {sentViaSmtp
                  ? `Confirmation email sent to ${result.user.email}.`
                  : `Confirmation email generated for ${result.user.email} (logged to server console — configure SMTP in backend/.env for live delivery).`}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleDownloadOffer}
                disabled={downloading}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-white border-2 border-[#0A0A0A] hover:bg-neutral-50 px-5 py-3.5 text-sm font-extrabold text-[#0A0A0A] transition"
              >
                {downloading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileDown className="h-4 w-4" />
                )}
                Download Offer Letter PDF
              </button>

              <button
                type="button"
                onClick={() => navigate('/workspace')}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#059669] hover:bg-[#047857] px-5 py-3.5 text-sm font-bold text-white shadow-md transition"
              >
                Open Student Workspace
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= FULL MULTI-SECTION APPLY FORM =================
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAFAFA] bg-dot-matrix py-10 sm:py-14 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8 space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <BadgeCheck className="h-4 w-4 text-emerald-600" />
            Instant Auto-Approval · Official Offer Letter
          </div>
          {referralFromUrl && (
            <div className="inline-flex items-center gap-2 ml-2 rounded-full bg-[#0B1120] text-emerald-400 px-3.5 py-1.5 text-xs font-mono font-bold">
              Invited via Referral: {referralFromUrl}
            </div>
          )}
          <h1 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-[#0A0A0A]">
            Internship Application Form
          </h1>
          <p className="text-sm sm:text-base text-neutral-600 max-w-xl mx-auto">
            Complete your details once to auto-enroll, receive your confirmation email, and
            instantly download your <strong>Korenta Technologies Offer Letter PDF</strong>.
          </p>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setSampleModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-300 bg-white hover:bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 shadow-sm transition"
            >
              <Eye className="h-3.5 w-3.5 text-emerald-600" />
              Preview Sample Certificate &amp; Offer Letter
            </button>
          </div>
          <p className="text-xs text-neutral-500">
            Already applied?{' '}
            <Link to="/login" className="font-bold text-[#0A0A0A] underline decoration-[#10B981] decoration-2 underline-offset-2">
              Student Login (Email + Mobile)
            </Link>
          </p>
        </div>

        <SampleCredentialsModal
          open={sampleModalOpen}
          onClose={() => setSampleModalOpen(false)}
        />

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl border border-neutral-200 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.12)] p-6 sm:p-10 space-y-8"
        >
          {error && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Section 1: Personal Details */}
          <fieldset className="space-y-4">
            <legend className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-[#0A0A0A] pb-2 border-b border-neutral-200 w-full">
              <User className="h-4 w-4 text-amber-500" />
              1. Personal Details
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-1.5">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={form.name}
                  onChange={handleChange('name')}
                  placeholder="e.g., Ananya Verma"
                  className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-1.5">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange('email')}
                  placeholder="ananya@college.edu"
                  className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-1.5">
                  Mobile Number (10-digit) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  inputMode="numeric"
                  maxLength={14}
                  value={form.mobile_number}
                  onChange={handleChange('mobile_number')}
                  placeholder="e.g., 9876543210"
                  className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-1.5">
                  Gender <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={form.gender}
                  onChange={handleChange('gender')}
                  className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50"
                >
                  <option value="">Select gender</option>
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-1.5">
                  City &amp; State <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.city_state}
                  onChange={handleChange('city_state')}
                  placeholder="e.g., Bengaluru, Karnataka"
                  className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50"
                />
              </div>
            </div>
          </fieldset>

          {/* Section 2: Academic Details */}
          <fieldset className="space-y-4">
            <legend className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-[#0A0A0A] pb-2 border-b border-neutral-200 w-full">
              <GraduationCap className="h-4 w-4 text-amber-500" />
              2. Academic Details
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-1.5">
                  College / University Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.college_name}
                  onChange={handleChange('college_name')}
                  placeholder="e.g., RV College of Engineering, Bengaluru"
                  className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-1.5">
                  Degree &amp; Branch <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.degree_branch}
                  onChange={handleChange('degree_branch')}
                  placeholder="e.g., BTech CSE, BCA, MCA"
                  className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-1.5">
                  Current Year / Semester <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.year_semester}
                  onChange={handleChange('year_semester')}
                  placeholder="e.g., 3rd Year / Sem 5"
                  className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50"
                />
              </div>
            </div>
          </fieldset>

          {/* Section 3: Internship Selection */}
          <fieldset className="space-y-4">
            <legend className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-[#0A0A0A] pb-2 border-b border-neutral-200 w-full">
              <Briefcase className="h-4 w-4 text-amber-500" />
              3. Internship Track &amp; Duration
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-1.5">
                  Selected Internship Domain (12 Available) <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={form.domain_id}
                  onChange={handleChange('domain_id')}
                  className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium focus:border-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50"
                >
                  {domains.length === 0 && <option value="">Loading domains...</option>}
                  {domains.map((dom) => (
                    <option key={dom.id} value={dom.id}>
                      {dom.title} ({dom.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-2">
                  Duration <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { days: 30, title: '1 Month', sub: '30 Days · Fast-track sprint' },
                    { days: 90, title: '3 Months', sub: '90 Days · Deep-dive capstone' },
                  ].map((opt) => {
                    const active = Number(form.duration_days) === opt.days;
                    return (
                      <button
                        key={opt.days}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, duration_days: opt.days }))}
                        className={`text-left rounded-2xl border-2 px-4 py-3.5 transition ${
                          active
                            ? 'border-[#0A0A0A] bg-emerald-50 ring-2 ring-[#10B981]'
                            : 'border-neutral-200 bg-white hover:border-neutral-300'
                        }`}
                      >
                        <p className="font-display font-extrabold text-sm sm:text-base text-[#0A0A0A]">
                          {opt.title}
                        </p>
                        <p className="text-xs text-neutral-600 mt-0.5">{opt.sub}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </fieldset>

          {/* Section 4: Social Profiles & Referral */}
          <fieldset className="space-y-4">
            <legend className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-[#0A0A0A] pb-2 border-b border-neutral-200 w-full">
              <Share2 className="h-4 w-4 text-amber-500" />
              4. Profiles &amp; Referral
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-1.5">
                  LinkedIn Profile URL <span className="text-xs font-normal text-neutral-400">(Optional)</span>
                </label>
                <input
                  type="url"
                  value={form.linkedin_url}
                  onChange={handleChange('linkedin_url')}
                  placeholder="https://linkedin.com/in/yourprofile"
                  className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-1.5">
                  GitHub Profile URL <span className="text-xs font-normal text-neutral-400">(Optional)</span>
                </label>
                <input
                  type="url"
                  value={form.github_url}
                  onChange={handleChange('github_url')}
                  placeholder="https://github.com/yourusername"
                  className="w-full rounded-xl border border-neutral-300 px-4 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-1.5">
                  How did you hear about Korenta? <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={form.referral_source}
                  onChange={handleChange('referral_source')}
                  className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm focus:border-[#0A0A0A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/50"
                >
                  {REFERRAL_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-60 px-7 py-4 text-sm font-bold uppercase tracking-wider text-white shadow-glow transition"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Auto-Approving &amp; Generating Offer Letter...
                </>
              ) : (
                <>
                  Submit Application &amp; Get Offer Letter
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
            <p className="mt-3 text-center text-xs text-neutral-500">
              Instant auto-approval • Log in anytime with your Email + Mobile Number.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
