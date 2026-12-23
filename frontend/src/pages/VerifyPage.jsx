import { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Linkedin,
  Loader2,
  Printer,
  Search,
  ShieldCheck,
  ShieldX,
  User,
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import { buildLinkedInAddCertUrl } from '../utils/links';

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + (dateStr.includes('T') ? '' : 'T00:00:00'));
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
}

function isOfferLetterRef(val) {
  return val.trim().toUpperCase().startsWith('KR-OL-');
}

export default function VerifyPage() {
  const { certId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const paramId = searchParams.get('id');
  const paramRef = searchParams.get('ref');
  const initialId = (certId || paramId || paramRef || '').trim().toUpperCase();

  const [inputId, setInputId] = useState(initialId);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [notFoundMessage, setNotFoundMessage] = useState('');

  const runVerification = useCallback(async (idToVerify) => {
    const clean = idToVerify.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setResult(null);
    setNotFoundMessage('');
    try {
      const params = isOfferLetterRef(clean) ? { ref: clean } : { id: clean };
      const { data } = await api.get('/api/verify', { params });
      setResult(data);
    } catch (err) {
      setNotFoundMessage(
        extractErrorMessage(err, `No verified Certificate or Offer Letter found for "${clean}".`)
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialId) {
      setInputId(initialId);
      runVerification(initialId);
    }
  }, [initialId, runVerification]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const clean = inputId.trim().toUpperCase();
    if (!clean) return;
    setSearchParams(isOfferLetterRef(clean) ? { ref: clean } : { id: clean });
    runVerification(clean);
  };

  const trySample = () => {
    const sample = 'KR-2026-0001';
    setInputId(sample);
    setSearchParams({ id: sample });
    runVerification(sample);
  };

  const isOfferLetter = result?.type === 'offer_letter';
  const durationDisplay =
    result?.duration ||
    (result?.duration_days === 90
      ? '3 Months (90 Days)'
      : result?.duration_days === 30
        ? '1 Month (30 Days)'
        : `${result?.duration_days} Days`);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 pb-20">
      {/* Dark Navy Hero Search Header */}
      <section className="no-print bg-navy text-white py-14 sm:py-16 px-4 border-b border-slate-800 relative overflow-hidden">
        <div className="absolute -top-20 right-10 h-72 w-72 rounded-full bg-electric/20 blur-3xl pointer-events-none" />
        <div className="relative max-w-2xl mx-auto text-center space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            Public Registry
          </div>

          <h1 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight">
            Verify a Korenta Credential
          </h1>
          <p className="text-sm sm:text-base text-slate-300">
            Enter a Certificate ID (e.g., <span className="font-mono text-amberbrand">KR-2026-0001</span>)
            or an Offer Letter Ref ID (e.g., <span className="font-mono text-amberbrand">KR-OL-2026-0001</span>)
            to instantly confirm authenticity.
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-6 flex flex-col sm:flex-row gap-3 bg-white p-2 rounded-2xl shadow-xl"
          >
            <div className="relative flex-1">
              <Search className="h-5 w-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={inputId}
                onChange={(e) => setInputId(e.target.value.toUpperCase())}
                placeholder="Enter Certificate ID (KR-2026-0001) or Offer Letter Ref (KR-OL-2026-0001)"
                className="w-full rounded-xl pl-11 pr-4 py-3 text-sm font-mono font-semibold text-navy placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !inputId.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-electric hover:bg-electric-dark disabled:opacity-60 px-6 py-3 text-sm font-bold text-white transition shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Verify Now
                </>
              )}
            </button>
          </form>

          <div className="pt-1 text-xs text-slate-400">
            Want to test?{' '}
            <button
              type="button"
              onClick={trySample}
              className="font-mono font-bold text-amberbrand hover:underline"
            >
              Try sample ID: KR-2026-0001
            </button>
          </div>
        </div>
      </section>

      {/* Verification Output Area */}
      <div className="max-w-3xl mx-auto px-4 mt-10">
        {result && (
          <div className="bg-white rounded-3xl border-2 border-emerald-500/40 shadow-card overflow-hidden">
            {/* Green Verified Header */}
            <div className="bg-emerald-50 border-b border-emerald-200 px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shrink-0">
                  {isOfferLetter ? (
                    <FileText className="h-8 w-8" />
                  ) : (
                    <CheckCircle2 className="h-8 w-8" />
                  )}
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-emerald-700">
                    {isOfferLetter ? 'Verified Offer Letter' : 'Authentic Credential'}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-display font-extrabold text-emerald-950">
                    {isOfferLetter ? 'Verified Offer Letter' : result.status}
                  </h2>
                  {isOfferLetter && (
                    <p className="mt-0.5 text-xs font-semibold text-emerald-700">
                      Status: {result.status}
                    </p>
                  )}
                </div>
              </div>

              <div className="sm:text-right">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  {isOfferLetter ? 'Offer Letter Ref ID' : 'Certificate ID'}
                </p>
                <p className="font-mono text-lg font-extrabold text-navy">
                  {isOfferLetter ? result.ref_id || result.enrollment_id : result.certificate_id}
                </p>
              </div>
            </div>

            {/* Details Grid */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-slate-100 text-navy flex items-center justify-center shrink-0">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Student Name
                    </p>
                    <p className="mt-0.5 text-lg font-display font-bold text-navy">
                      {result.student_name}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-slate-100 text-navy flex items-center justify-center shrink-0">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      College / Institution
                    </p>
                    <p className="mt-0.5 text-base font-semibold text-navy">
                      {result.college || result.college_name}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-blue-50 text-electric flex items-center justify-center shrink-0">
                    {isOfferLetter ? (
                      <FileText className="h-5 w-5" />
                    ) : (
                      <Award className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Internship Domain
                    </p>
                    <p className="mt-0.5 text-base font-bold text-navy">
                      {result.domain || result.domain_title}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-amber-50 text-amberbrand-dark flex items-center justify-center shrink-0">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Duration
                    </p>
                    <p className="mt-0.5 text-base font-bold text-navy">
                      {durationDisplay} Virtual Internship
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-slate-100 text-navy flex items-center justify-center shrink-0">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {isOfferLetter ? 'Internship Dates' : 'Internship Period'}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-700">
                      {formatDate(result.start_date)} — {formatDate(result.end_date)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {isOfferLetter ? 'Offer Status' : 'Issue Date'}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-navy">
                      {isOfferLetter ? result.status : formatDate(result.issue_date)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="text-xs text-slate-500">
                  Issued by <strong className="text-navy">{result.issuer}</strong> •{' '}
                  {isOfferLetter ? 'Ref ID' : 'Enrollment Ref'}:{' '}
                  <span className="font-mono font-semibold text-slate-700">
                    {result.ref_id || result.enrollment_id}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {!isOfferLetter && result.certificate_id && (
                    <a
                      href={buildLinkedInAddCertUrl({
                        domainTitle: result.domain || result.domain_title,
                        certId: result.certificate_id,
                        issueDateStr: result.issue_date,
                      })}
                      target="_blank"
                      rel="noreferrer"
                      className="no-print inline-flex items-center justify-center gap-2 rounded-xl bg-[#0A66C2] hover:bg-[#004182] px-4 py-2 text-xs font-bold text-white transition"
                    >
                      <Linkedin className="h-4 w-4" />
                      Add to LinkedIn Profile
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="no-print inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 hover:border-[#0B1120] px-4 py-2 text-xs font-bold text-[#0B1120] transition"
                  >
                    <Printer className="h-4 w-4" />
                    Print Verification
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {notFoundMessage && (
          <div className="bg-white rounded-3xl border-2 border-rose-200 p-10 text-center shadow-card">
            <div className="mx-auto mb-4 h-14 w-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <ShieldX className="h-8 w-8" />
            </div>
            <h2 className="text-2xl font-display font-extrabold text-navy">
              Record Not Found
            </h2>
            <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              {notFoundMessage} Double-check the ID format (for example,{' '}
              <span className="font-mono font-semibold text-navy">KR-2026-0001</span> or{' '}
              <span className="font-mono font-semibold text-navy">KR-OL-2026-0001</span>) or contact{' '}
              <a href="mailto:support@korenta.online" className="text-electric font-semibold hover:underline">
                support@korenta.online
              </a>
              .
            </p>
          </div>
        )}

        {!result && !notFoundMessage && !loading && (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center shadow-sm">
            <ShieldCheck className="mx-auto h-10 w-10 text-slate-300 mb-3" />
            <p className="text-sm font-medium text-slate-600">
              Enter a Korenta Certificate ID or Offer Letter Ref ID above to view official verification records.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
