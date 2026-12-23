import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const FALLBACK_DOMAINS = [
  'Web Development (Frontend)',
  'Full Stack Development (MERN / FastAPI)',
  'Python Programming',
  'Data Science & Analytics',
  'Machine Learning & AI',
  'Cyber Security',
  'Java Programming',
  'C / C++ Programming',
  'Android / App Development',
  'UI/UX Design',
  'Cloud Computing & DevOps',
  'Digital Marketing & Content Strategy',
];

export default function SampleCertificatePreview({ domains = [] }) {
  const domainOptions = useMemo(() => {
    const titles = (domains || []).map((d) => d.title).filter(Boolean);
    return titles.length > 0 ? titles : FALLBACK_DOMAINS;
  }, [domains]);

  const [previewName, setPreviewName] = useState('');
  const [selectedDomain, setSelectedDomain] = useState(domainOptions[0]);

  useEffect(() => {
    if (!domainOptions.includes(selectedDomain)) {
      setSelectedDomain(domainOptions[0]);
    }
  }, [domainOptions, selectedDomain]);

  const displayName = previewName.trim() || 'YOUR NAME';

  return (
    <section
      id="sample-certificate"
      className="bg-white border-t border-b border-slate-200/80 py-20 sm:py-24 relative overflow-hidden"
    >
      {/* Subtle soft ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.12)_0%,transparent_70%)] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(245,158,11,0.10)_0%,transparent_70%)] blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column — Copy & Trust Details */}
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              Interactive Preview
            </span>

            <h2 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-[#0B1120] leading-[1.12]">
              Your name looks good on a{' '}
              <span className="text-mint-gradient">verified credential.</span>
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Every Korenta Technologies Completion Certificate carries our official{' '}
              <strong className="text-[#0B1120]">
                MSME (Udyam) Reg. No:{' '}
                <span className="font-mono text-emerald-800">UDYAM-BR-03-0054937</span>
              </strong>
              , dual executive signatures, and live QR verification that recruiters and colleges can
              confirm in seconds.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/apply"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B1120] hover:bg-[#059669] px-5 py-3 text-sm font-bold text-white transition shadow-sm"
              >
                Start Your Internship
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/verify?id=KR-2026-0001"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 hover:border-[#0B1120] px-4 py-3 text-sm font-semibold text-[#0B1120] transition"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Verify Live Sample
              </Link>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed border-l-2 border-amber-400 pl-3">
              This is a live sample. Your real certificate carries your dates and a scannable QR
              anyone can verify.
            </p>
          </div>

          {/* Right Column — Framed Mockup + Interactive Controls Below */}
          <div className="lg:col-span-7 space-y-5">
            {/* Sleek Framed Certificate Mockup */}
            <div className="rounded-3xl bg-[#0B1120] p-2.5 sm:p-3.5 shadow-[0_28px_72px_-26px_rgba(11,17,32,0.45)]">
              <div className="rounded-2xl border-2 border-amber-500/80 bg-white p-5 sm:p-7 relative overflow-hidden">
                {/* Subtle diagonal SAMPLE watermark */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute inset-0 flex items-center justify-center -rotate-[18deg]"
                >
                  <span className="font-display font-black text-6xl sm:text-8xl tracking-[0.22em] text-[#0B1120]/[0.055]">
                    SAMPLE
                  </span>
                </div>

                {/* Top row: Brand | MSME Badge | Cert ID + QR */}
                <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <p className="font-display font-extrabold text-base text-[#0B1120] leading-tight">
                      Koren<span className="text-blue-600">ta</span>{' '}
                      <span className="text-[10px] tracking-widest text-slate-500 uppercase font-bold">
                        Technologies
                      </span>
                    </p>
                    <p className="text-[10px] text-slate-500">Build Real Skills. Prove Your Work.</p>
                  </div>

                  <div className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-full bg-amber-50 border border-amber-400 px-3 py-1 text-[10px] font-bold text-amber-900">
                    <BadgeCheck className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                    <span className="font-mono">UDYAM-BR-03-0054937</span>
                  </div>

                  <div className="inline-flex items-center gap-2.5 self-start sm:self-center rounded-xl border border-slate-200 bg-slate-50/90 pl-2.5 pr-2 py-1.5">
                    <div className="border-l-2 border-emerald-500 pl-2">
                      <p className="text-[7px] font-bold uppercase tracking-wider text-emerald-700">
                        Verified ID
                      </p>
                      <p className="font-mono text-[11px] font-extrabold text-[#0B1120]">
                        KR-2026-0001
                      </p>
                    </div>
                    <div className="flex flex-col items-center justify-center rounded-lg bg-white border border-slate-200 p-1">
                      <QrCode className="h-7 w-7 text-[#0B1120]" />
                      <span className="text-[5.5px] font-bold text-slate-500 tracking-wide">
                        SCAN
                      </span>
                    </div>
                  </div>
                </div>

                {/* Certificate Title & Real-Time Name / Domain */}
                <div className="relative text-center py-5 sm:py-6 space-y-2">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-amber-700">
                    Korenta Technologies • Official Internship Credential
                  </p>
                  <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#0B1120]">
                    Certificate of Completion
                  </h3>
                  <div className="mx-auto w-28 h-0.5 bg-gradient-to-r from-transparent via-amber-500 to-transparent" />

                  <p className="pt-1 text-[10px] uppercase tracking-widest text-slate-500">
                    This certificate is proudly presented to
                  </p>

                  <p
                    className={`font-serif italic font-bold text-2xl sm:text-[34px] leading-tight px-2 break-words transition-all ${
                      previewName.trim()
                        ? 'text-[#0B1120]'
                        : 'text-slate-400 tracking-wider not-italic font-display text-xl sm:text-2xl'
                    }`}
                  >
                    {displayName}
                  </p>

                  <div className="mx-auto w-52 sm:w-64 h-px bg-amber-500/80" />

                  <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto leading-relaxed pt-1">
                    for successfully completing the <strong>Virtual Internship</strong> in{' '}
                    <strong className="text-[#0B1120]">{selectedDomain}</strong> at{' '}
                    <strong className="text-[#0B1120]">Korenta Technologies</strong>, fulfilling all
                    assigned milestones and submitting verifiable proof of work.
                  </p>
                </div>

                {/* Dual Signatures + Official Seal */}
                <div className="relative grid grid-cols-3 items-end gap-2 pt-3 border-t border-slate-100 text-center">
                  <div>
                    <p className="font-serif italic text-xs sm:text-sm text-[#0B1120] border-b border-slate-400 pb-0.5 mx-auto max-w-[130px]">
                      Pushkar Kumar
                    </p>
                    <p className="mt-1 text-[9.5px] sm:text-[10.5px] font-bold text-[#0B1120]">
                      Pushkar Kumar
                    </p>
                    <p className="text-[7px] sm:text-[8px] font-bold uppercase tracking-wide text-amber-700">
                      Founder, Korenta
                    </p>
                  </div>

                  <div className="flex justify-center">
                    <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-[#0B1120] border-2 border-amber-400 text-white flex flex-col items-center justify-center shadow-sm">
                      <span className="text-[5.5px] font-bold text-amber-400 tracking-wider">
                        AUTHENTIC
                      </span>
                      <span className="text-[8.5px] sm:text-[9.5px] font-extrabold leading-none">
                        Korenta
                      </span>
                      <span className="text-[5.5px] text-slate-300 tracking-wide">EST. 2026</span>
                    </div>
                  </div>

                  <div>
                    <p className="font-serif italic text-xs sm:text-sm text-[#0B1120] border-b border-slate-400 pb-0.5 mx-auto max-w-[130px]">
                      Meraj Fathima
                    </p>
                    <p className="mt-1 text-[9.5px] sm:text-[10.5px] font-bold text-[#0B1120]">
                      Meraj Fathima
                    </p>
                    <p className="text-[7px] sm:text-[8px] font-bold uppercase tracking-wide text-amber-700">
                      CHRO, Korenta
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Two Interactive Controls Below the Preview Card */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-slate-50 border border-slate-200 p-4 sm:p-5">
              <div>
                <label
                  htmlFor="sample-cert-name"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  See your name on it
                </label>
                <input
                  id="sample-cert-name"
                  type="text"
                  maxLength={48}
                  value={previewName}
                  onChange={(e) => setPreviewName(e.target.value)}
                  placeholder="Type your name"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B1120] placeholder:font-normal placeholder:text-slate-400 focus:border-[#0B1120] focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
                />
              </div>

              <div>
                <label
                  htmlFor="sample-cert-domain"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  Your domain
                </label>
                <select
                  id="sample-cert-domain"
                  value={selectedDomain}
                  onChange={(e) => setSelectedDomain(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0B1120] focus:border-[#0B1120] focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
                >
                  {domainOptions.map((title) => (
                    <option key={title} value={title}>
                      {title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
