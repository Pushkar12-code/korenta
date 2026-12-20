import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Search,
  ShieldCheck,
  ShieldX,
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import { formatDurationLabel } from '../utils/links';

export default function LiveVerifyWidget() {
  const [certInput, setCertInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const lookup = async (rawId) => {
    const clean = rawId.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setResult(null);
    setErrorMsg('');
    try {
      const { data } = await api.get(`/api/verify/${encodeURIComponent(clean)}`);
      setResult(data);
    } catch (err) {
      setErrorMsg(
        extractErrorMessage(err, `Certificate ID "${clean}" was not found.`)
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    lookup(certInput);
  };

  const trySample = () => {
    const sample = 'CM-2026-0001';
    setCertInput(sample);
    lookup(sample);
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="rounded-3xl bg-white border border-slate-200 p-7 sm:p-10 shadow-card space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Live Public Registry
            </span>
            <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-[#0B1120]">
              Try live certificate verification
            </h2>
            <p className="text-sm text-slate-600">
              Test how recruiters instantly confirm any CodeMint credential without reloading.
            </p>
          </div>
          <button
            type="button"
            onClick={trySample}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 px-4 py-2 text-xs font-mono font-bold text-emerald-800 transition self-start md:self-auto shrink-0"
          >
            Try CM-2026-0001
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={certInput}
              onChange={(e) => setCertInput(e.target.value.toUpperCase())}
              placeholder="Enter Certificate ID (e.g., CM-2026-0001)"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 focus:bg-white pl-11 pr-4 py-3 text-sm font-mono font-semibold text-[#0B1120] placeholder:font-sans placeholder:font-normal focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !certInput.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1120] hover:bg-[#059669] disabled:opacity-60 px-6 py-3 text-sm font-bold text-white transition shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Checking...
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                Verify ID
              </>
            )}
          </button>
        </form>

        {/* Live Animated Verified Result */}
        {result && (
          <div className="panel-fade-in rounded-2xl bg-emerald-50 border-2 border-emerald-400/60 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-start gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                    Verified Credential
                  </span>
                  <span className="font-mono text-xs font-bold bg-white border border-emerald-300 px-2 py-0.5 rounded-md text-[#0B1120]">
                    {result.certificate_id}
                  </span>
                </div>
                <p className="text-lg font-display font-bold text-[#0B1120]">
                  {result.student_name}{' '}
                  <span className="text-sm font-medium text-emerald-800">
                    · {result.domain_title}
                  </span>
                </p>
                <p className="text-xs text-emerald-900/80">
                  {result.college_name} · {formatDurationLabel(result.duration_days)} · Issued by{' '}
                  <strong>{result.issuer}</strong>
                </p>
              </div>
            </div>

            <Link
              to={`/verify?id=${encodeURIComponent(result.certificate_id)}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-xs font-bold text-white transition shrink-0"
            >
              Full Record
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {errorMsg && (
          <div className="panel-fade-in rounded-2xl bg-rose-50 border border-rose-200 px-5 py-4 flex items-center gap-3 text-sm text-rose-700">
            <ShieldX className="h-5 w-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>
    </section>
  );
}
