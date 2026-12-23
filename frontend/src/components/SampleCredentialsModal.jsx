import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  FileText,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';

export default function SampleCredentialsModal({ open, onClose }) {
  const [activeTab, setActiveTab] = useState('certificate');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/70 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Sample Certificate and Offer Letter Preview"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[92vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-7 py-4 border-b border-slate-200 bg-slate-50/90">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Official Credential Preview
            </span>
            <h2 className="text-lg sm:text-xl font-display font-extrabold text-[#0B1120]">
              Sample Certificate &amp; Offer Letter
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview modal"
            className="h-9 w-9 rounded-full border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center transition shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="px-5 sm:px-7 pt-4 bg-white">
          <div className="inline-flex w-full sm:w-auto rounded-2xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('certificate')}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
                activeTab === 'certificate'
                  ? 'bg-[#0B1120] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0B1120]'
              }`}
            >
              <Award className="h-4 w-4 text-amber-400" />
              Sample Certificate
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('offer')}
              className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
                activeTab === 'offer'
                  ? 'bg-[#0B1120] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0B1120]'
              }`}
            >
              <FileText className="h-4 w-4 text-emerald-400" />
              Sample Offer Letter
            </button>
          </div>
        </div>

        {/* Preview Body */}
        <div className="overflow-y-auto px-5 sm:px-7 py-5 bg-white flex-1">
          {activeTab === 'certificate' ? (
            <div className="rounded-2xl bg-[#0B1120] p-2 sm:p-3 shadow-lg">
              <div className="rounded-xl border-2 border-amber-500/80 bg-white p-4 sm:p-6 relative overflow-hidden">
                {/* Subtle diagonal watermark */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute inset-0 flex items-center justify-center -rotate-12 opacity-[0.03] font-display font-black text-6xl sm:text-7xl tracking-widest text-[#0B1120]"
                >
                  KORENTA
                </div>

                {/* Top row: Brand | MSME Pill | Verification QR Box */}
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
                    <span className="font-mono">MSME: UDYAM-BR-03-0054937</span>
                  </div>

                  <Link
                    to="/verify?id=KR-2026-0001"
                    onClick={onClose}
                    className="inline-flex items-center gap-2.5 self-start sm:self-center rounded-xl border border-slate-200 bg-slate-50/80 hover:border-emerald-400 pl-3 pr-2 py-1.5 transition"
                    title="Verify KR-2026-0001"
                  >
                    <div className="border-l-2 border-emerald-500 pl-2">
                      <p className="text-[8px] font-bold uppercase tracking-wider text-emerald-700">
                        Verified Cert ID
                      </p>
                      <p className="font-mono text-xs font-extrabold text-[#0B1120]">
                        KR-2026-0001
                      </p>
                    </div>
                    <div className="flex flex-col items-center justify-center rounded-lg bg-white border border-slate-200 p-1">
                      <QrCode className="h-8 w-8 text-[#0B1120]" />
                      <span className="text-[6px] font-bold text-slate-500 tracking-wide">
                        SCAN
                      </span>
                    </div>
                  </Link>
                </div>

                {/* Certificate Body */}
                <div className="relative text-center py-5 sm:py-6 space-y-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-700">
                    Korenta Technologies • Official Internship Credential
                  </p>
                  <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#0B1120]">
                    Certificate of Completion
                  </h3>
                  <div className="mx-auto w-28 h-0.5 bg-gradient-to-r from-transparent via-amber-500 to-transparent" />
                  <p className="pt-1 text-[10px] uppercase tracking-widest text-slate-500">
                    This certificate is proudly presented to
                  </p>
                  <p className="font-serif italic text-2xl sm:text-3xl font-bold text-[#0B1120]">
                    Aarav Mehta
                  </p>
                  <div className="mx-auto w-48 h-px bg-amber-500/80" />
                  <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto leading-relaxed pt-1">
                    for successfully completing the <strong>Virtual Internship</strong> in{' '}
                    <strong className="text-[#0B1120]">Web Development (Frontend)</strong> at{' '}
                    <strong className="text-[#0B1120]">Korenta Technologies</strong>, fulfilling all
                    assigned milestones and submitting verifiable proof of work.
                  </p>
                </div>

                {/* Dual Signatures + Seal */}
                <div className="relative grid grid-cols-3 items-end gap-2 pt-3 border-t border-slate-100 text-center">
                  <div>
                    <p className="font-serif italic text-sm text-[#0B1120] border-b border-slate-400 pb-0.5 mx-auto max-w-[130px]">
                      Pushkar Kumar
                    </p>
                    <p className="mt-1 text-[10px] font-bold text-[#0B1120]">Pushkar Kumar</p>
                    <p className="text-[8px] font-bold uppercase tracking-wide text-amber-700">
                      Founder, Korenta
                    </p>
                  </div>

                  <div className="flex justify-center">
                    <div className="h-14 w-14 rounded-full bg-[#0B1120] border-2 border-amber-400 text-white flex flex-col items-center justify-center shadow-sm">
                      <span className="text-[6px] font-bold text-amber-400 tracking-wider">
                        AUTHENTIC
                      </span>
                      <span className="text-[9px] font-extrabold leading-none">Korenta</span>
                      <span className="text-[6px] text-slate-300 tracking-wide">VERIFIED</span>
                    </div>
                  </div>

                  <div>
                    <p className="font-serif italic text-sm text-[#0B1120] border-b border-slate-400 pb-0.5 mx-auto max-w-[130px]">
                      Meraj Fathima
                    </p>
                    <p className="mt-1 text-[10px] font-bold text-[#0B1120]">Meraj Fathima</p>
                    <p className="text-[8px] font-bold uppercase tracking-wide text-amber-700">
                      CHRO, Korenta
                    </p>
                  </div>
                </div>

                {/* Bottom metadata */}
                <p className="relative mt-4 text-center text-[9px] text-slate-500 font-medium">
                  MSME (Udyam) Reg. No: <span className="font-mono font-bold">UDYAM-BR-03-0054937</span>{' '}
                  • Verify at www.korenta.online/verify?id=KR-2026-0001
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-lg overflow-hidden">
              {/* Top Corporate Bar */}
              <div className="flex h-2">
                <div className="w-[72%] bg-[#0B1120]" />
                <div className="w-[28%] bg-amber-400" />
              </div>

              <div className="p-5 sm:p-7 space-y-5 relative overflow-hidden">
                {/* Watermark */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute inset-0 flex items-center justify-center -rotate-12 opacity-[0.03] font-display font-black text-6xl tracking-widest text-[#0B1120]"
                >
                  KORENTA
                </div>

                {/* Letterhead Header */}
                <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
                  <div>
                    <p className="font-display font-extrabold text-base text-[#0B1120]">
                      Koren<span className="text-blue-600">ta</span>{' '}
                      <span className="text-[10px] tracking-widest text-slate-500 uppercase font-bold">
                        Technologies
                      </span>
                    </p>
                    <p className="text-[10px] text-slate-500">Build Real Skills. Prove Your Work.</p>
                  </div>
                  <p className="text-[10px] font-medium text-slate-500">
                    India | support@korenta.online | korenta.online
                  </p>
                </div>

                {/* Title */}
                <div className="relative text-center">
                  <h3 className="text-base sm:text-lg font-display font-extrabold tracking-wide text-[#0B1120] uppercase">
                    Internship Offer Letter
                  </h3>
                  <div className="mx-auto mt-1.5 w-24 h-0.5 rounded-full bg-amber-400" />
                </div>

                {/* Date / Ref + Scan to Verify QR */}
                <div className="relative flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div className="text-xs space-y-1">
                    <p className="text-slate-700">
                      <strong className="text-[#0B1120]">Date:</strong> Cohort Issue Date
                    </p>
                    <p className="text-slate-700">
                      <strong className="text-[#0B1120]">Ref.:</strong>{' '}
                      <span className="font-mono font-bold text-[#0B1120]">KR-OL-2026-0001</span>
                    </p>
                  </div>
                  <Link
                    to="/verify?ref=KR-OL-2026-0001"
                    onClick={onClose}
                    className="inline-flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 hover:border-emerald-400 px-2.5 py-2 transition"
                    title="Verify Offer Letter Ref KR-OL-2026-0001"
                  >
                    <QrCode className="h-9 w-9 text-[#0B1120]" />
                    <span className="mt-0.5 text-[7px] font-bold uppercase tracking-wider text-slate-500">
                      Scan to Verify
                    </span>
                  </Link>
                </div>

                {/* Letter Body Snippet */}
                <div className="relative space-y-2.5 text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                  <p className="font-bold text-[#0B1120]">Dear Aarav Mehta,</p>
                  <p>
                    Congratulations! We are pleased to inform you that you have been selected for
                    the position of <strong>Web Development (Frontend) Intern</strong> at{' '}
                    <strong>Korenta Technologies</strong>. You will work on practical, real-world
                    projects submitted through the Korenta Student Workspace.
                  </p>
                  <p>
                    Top performers demonstrating exceptional consistency and project quality will be
                    eligible for an exclusive <strong>Korenta Goodies Kit</strong> and a{' '}
                    <strong>Letter of Recommendation</strong>.
                  </p>
                </div>

                {/* Single Signatory | Official Seal | MSME Registered Badge */}
                <div className="relative grid grid-cols-1 sm:grid-cols-3 items-center gap-4 pt-3">
                  <div>
                    <p className="text-[10px] font-bold text-[#0B1120] mb-1">
                      For Korenta Technologies
                    </p>
                    <p className="font-serif italic text-base text-[#0B1120] border-b border-slate-800 pb-0.5 max-w-[160px]">
                      Pushkar Kumar
                    </p>
                    <p className="mt-1 text-xs font-bold text-[#0B1120]">Pushkar Kumar</p>
                    <p className="text-[10px] font-semibold text-slate-600">
                      Founder &amp; Authorized Signatory
                    </p>
                    <p className="text-[10px] text-slate-500">Korenta Technologies</p>
                  </div>

                  <div className="flex justify-start sm:justify-center">
                    <div className="h-16 w-16 rounded-full border-2 border-[#0B1120] flex flex-col items-center justify-center text-center ring-2 ring-amber-400 ring-inset">
                      <span className="text-[6px] font-extrabold text-[#0B1120]">KORENTA</span>
                      <span className="text-[5px] font-bold text-slate-500">TECHNOLOGIES</span>
                      <span className="text-[5.5px] font-bold text-amber-700">OFFICIAL SEAL</span>
                      <span className="text-[5px] text-slate-500">INDIA</span>
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-300 overflow-hidden bg-white shadow-sm">
                    <div className="bg-[#0B1120] px-2.5 py-1 flex items-center justify-between border-b border-amber-400">
                      <span className="inline-flex items-center gap-1 text-[8px] font-bold text-white">
                        <BadgeCheck className="h-3 w-3 text-amber-400" />
                        MSME REGISTERED
                      </span>
                      <span className="text-[6px] font-bold text-amber-400">GOVT. OF INDIA</span>
                    </div>
                    <div className="p-2 text-center space-y-1">
                      <p className="text-[8px] text-slate-600">Ministry of MSME, Govt. of India</p>
                      <p className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 font-mono text-[9px] font-bold text-[#0B1120]">
                        UDYAM-BR-03-0054937
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer strip */}
              <div className="bg-slate-50 border-t border-slate-200 px-4 py-2.5 text-center text-[10px] font-semibold text-slate-600">
                korenta.online &nbsp;|&nbsp; support@korenta.online &nbsp;|&nbsp; MSME (Udyam) Reg.
                No: UDYAM-BR-03-0054937
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-7 py-4 border-t border-slate-200 bg-slate-50">
          <p className="text-xs text-slate-500">
            Every approved credential is publicly verifiable 24/7.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/verify?id=KR-2026-0001"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-bold text-white transition"
            >
              Verify Live Sample (KR-2026-0001)
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-100 px-4 py-2 text-xs sm:text-sm font-bold text-[#0B1120] transition"
            >
              Back to Form
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
