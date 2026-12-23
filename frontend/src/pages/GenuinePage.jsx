import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  FileSignature,
  Github,
  Linkedin,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';


const PILLARS = [
  {
    title: 'Official Virtual Internship',
    desc: 'Every Korenta Technologies Offer Letter and Certificate carries our official corporate letterhead, unique reference ID, and dual executive signatures.',
    icon: BadgeCheck,
  },
  {
    title: 'Transparent Program Structure',
    desc: 'Every milestone requirement, evaluation criterion, and credential verification rule is clearly stated upfront before you apply.',
    icon: Sparkles,
  },
  {
    title: 'Proof-of-Work Task Review',
    desc: 'Certificates are never handed out blindly. Every student must submit real GitHub repository URLs and working live demos covering all 5 core tasks (1-Month track) or 6 milestones including a Capstone Project (3-Month track) before approval.',
    icon: Github,
  },
  {
    title: 'Public 24/7 Certificate Verification',
    desc: 'Every approved credential receives a permanent unique ID (e.g., KR-2026-0001). Recruiters, colleges, and HR teams can confirm authenticity anytime on /verify.',
    icon: ShieldCheck,
  },
  {
    title: 'Dual Executive Signatures',
    desc: 'All official documents are issued and co-signed by Founder Pushkar Kumar and CHRO Meraj Fathima with clean traceability via unique Reference IDs (KR-OL-2026-XXXX).',
    icon: FileSignature,
  },
  {
    title: 'Public Student Portfolios',
    desc: 'Every intern gets a shareable portfolio at /u/:username linking directly to their verified credential and shipped project repositories.',
    icon: Linkedin,
  },
];

export default function GenuinePage() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAFAFA] bg-dot-matrix pb-20">
      {/* Hero */}
      <section className="relative overflow-hidden bg-white border-b border-slate-200/80">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-[640px] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.14)_0%,rgba(6,182,212,0.06)_50%,transparent_72%)] blur-2xl"
        />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1 text-xs font-bold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Transparency &amp; Trust Report
          </div>
          <h1 className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight text-[#0B1120]">
            Is Korenta <span className="text-mint-gradient">genuine?</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            A clear, honest breakdown of how Korenta Technologies works, how tasks are reviewed,
            and how recruiters verify every certificate we issue.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 space-y-10">
        {/* Government Registration Verification Card */}
        <section className="rounded-3xl bg-[#0B1120] border border-emerald-500/30 p-7 sm:p-9 text-white shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <BadgeCheck className="h-3.5 w-3.5" />
              Government Registration
            </span>
            <h2 className="text-xl sm:text-2xl font-display font-extrabold leading-snug">
              Korenta Technologies — MSME (Udyam) Reg. No:{' '}
              <span className="font-mono text-emerald-400">UDYAM-BR-03-0054937</span>
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Registered as a Proprietorship under the Government of India, Ministry of Micro, Small
              and Medium Enterprises (MSME). Students, parents, and recruiters can verify this Udyam
              registration number anytime on the official Ministry of MSME portal.
            </p>
          </div>
          <a
            href="https://udyamregistration.gov.in/Government-India/Ministry-MSME-registration.htm"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0B1120] px-5 py-3 text-xs sm:text-sm font-bold transition shrink-0"
          >
            Official MSME Portal
            <ExternalLink className="h-4 w-4" />
          </a>
        </section>

        {/* Trust Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:border-emerald-400 transition"
              >
                <div className="h-11 w-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mb-4">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="font-display font-bold text-base text-[#0B1120]">{item.title}</h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Honest Expectations Callout */}
        <section className="bg-white rounded-2xl border border-slate-200 p-7 sm:p-9 shadow-card space-y-5">
          <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-widest text-emerald-700">
            <Lock className="h-4 w-4" />
            Honest Expectations
          </div>
          <h2 className="text-2xl font-display font-extrabold text-[#0B1120]">
            What Korenta is — and isn&apos;t
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-5 space-y-2.5">
              <p className="font-bold text-emerald-950">What you DO get:</p>
              <ul className="space-y-2 text-emerald-900">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  Structured, project-based virtual internship (1 or 3 Months)
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  Official dual-signed Offer Letter &amp; Verified Certificate PDFs
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  5 real portfolio projects &amp; public `/u/:username` profile
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  Editable college submission Internship Report template
                </li>
              </ul>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 space-y-2.5">
              <p className="font-bold text-[#0B1120]">What we clearly state upfront:</p>
              <ul className="space-y-2 text-slate-700 list-disc pl-5">
                <li>This is a self-paced, unpaid skill-building virtual internship.</li>
                <li>We do not promise guaranteed job placement.</li>
                <li>Optional add-on services are strictly voluntary when offered.</li>
                <li>Copied or broken project links are rejected until fixed.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Live Verification CTA */}
        <section className="rounded-3xl bg-[#0B1120] border border-slate-800 p-8 sm:p-10 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              See It Yourself
            </p>
            <h3 className="text-2xl font-display font-extrabold">
              Test our live Certificate Verification Registry.
            </h3>
            <p className="text-sm text-slate-300">
              Verify sample certificate <span className="font-mono text-emerald-400">KR-2026-0001</span>{' '}
              or reach out directly if you have any questions about Korenta Technologies.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/verify?id=KR-2026-0001"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-5 py-3 text-sm font-bold text-[#0B1120] transition"
            >
              Verify KR-2026-0001
              <ExternalLink className="h-4 w-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-600 hover:border-white px-5 py-3 text-sm font-semibold text-white transition"
            >
              Contact Us
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
