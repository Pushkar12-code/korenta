import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  FileSignature,
  Gift,
  Globe,
  Linkedin,
  ListChecks,
  ShieldCheck,
  Shirt,
  Sparkles,
  Sticker,
} from 'lucide-react';

export default function WhatYouUnlockBento({ isAuthenticated }) {
  return (
    <section id="upgrades" className="bg-[#0B1120] text-white py-20 sm:py-24 relative overflow-hidden">
      {/* Subtle radial glow orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.18)_0%,transparent_70%)] blur-3xl animate-aurora-mint"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-1/5 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(6,182,212,0.16)_0%,transparent_70%)] blur-3xl animate-aurora-cyan"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-300 mb-3">
              <Sparkles className="h-3.5 w-3.5" />
              What You Unlock
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-extrabold tracking-tight leading-tight">
              Everything you need to ship{' '}
              <span className="text-mint-gradient">credible tech proof.</span>
            </h2>
          </div>
          <Link
            to={isAuthenticated ? '/workspace' : '/apply'}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-6 py-3 text-sm font-bold text-[#0B1120] transition shadow-glow hover:-translate-y-0.5 self-start lg:self-auto"
          >
            Start Internship
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* 5-Card Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
          {/* Card 1: Instant Offer Letter (span 3) */}
          <div className="md:col-span-3 rounded-3xl bg-white/[0.04] hover:bg-white/[0.07] border border-slate-800 hover:border-emerald-500/50 backdrop-blur-md p-7 transition-all group flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="h-12 w-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <FileSignature className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-emerald-500/10 border border-emerald-400/30 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Auto-Approved
                </span>
              </div>
              <div>
                <h3 className="text-xl font-display font-bold text-white">
                  Instant Offer Letter PDF
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Zero waiting queue. The second you apply, download an executive 3-paragraph
                  corporate Offer Letter with unique ID{' '}
                  <span className="font-mono text-emerald-400">KR-OL-2026-XXXX</span>.
                </p>
              </div>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>Signed by Founder <strong className="text-slate-200">Pushkar Kumar</strong></span>
              <span className="text-emerald-400 font-semibold">Digitally Signed Official Offer Letter</span>
            </div>
          </div>

          {/* Card 2: LinkedIn-Unlocked Track Tasks (span 3) */}
          <div className="md:col-span-3 rounded-3xl bg-white/[0.04] hover:bg-white/[0.07] border border-slate-800 hover:border-cyan-500/50 backdrop-blur-md p-7 transition-all group flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="h-12 w-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <ListChecks className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-cyan-500/10 border border-cyan-400/30 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                  Real Projects
                </span>
              </div>
              <div>
                <h3 className="text-xl font-display font-bold text-white">
                  LinkedIn-Unlocked Milestones
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Share your offer letter, upload the screenshot, and unlock 5 real engineering
                  sprint tickets (KOR-101 to KOR-105) or 6 milestones including a Capstone Project
                  (3-Month track).
                </p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {['KOR-101', 'KOR-102', 'KOR-103', 'KOR-104', 'KOR-105', 'CAP'].map((t, i) => (
                <div
                  key={t}
                  className={`rounded-lg py-1.5 px-1 text-center font-mono text-[10px] font-bold border whitespace-nowrap ${
                    i === 5
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-slate-300'
                  }`}
                >
                  {t}
                </div>
              ))}
            </div>
          </div>

          {/* Card 3: Public Portfolio (span 2) */}
          <div className="md:col-span-2 rounded-3xl bg-white/[0.04] hover:bg-white/[0.07] border border-slate-800 hover:border-emerald-500/50 backdrop-blur-md p-6 transition-all group flex flex-col justify-between">
            <div className="space-y-4">
              <div className="h-11 w-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Globe className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-display font-bold text-white">Public Portfolio</h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  A clean, resume-ready showcase page linking all 5 shipped GitHub repositories,
                  live demos, and verified credentials.
                </p>
              </div>
            </div>
            <div className="mt-5 rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 font-mono text-xs text-emerald-400 truncate">
              www.korenta.online/u/your-name
            </div>
          </div>

          {/* Card 4: Top Performers Goodies Kit (span 2 — Shimmer border) */}
          <div className="md:col-span-2 shimmer-mint rounded-3xl bg-gradient-to-br from-emerald-500/15 via-slate-900/90 to-cyan-500/10 border border-emerald-400/45 p-6 backdrop-blur-md transition-all hover:-translate-y-1 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="h-11 w-11 rounded-2xl bg-emerald-500 text-[#0B1120] flex items-center justify-center shadow-sm">
                  <Gift className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-emerald-400/20 text-emerald-300 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                  Standout Perk
                </span>
              </div>
              <div>
                <h3 className="text-lg font-display font-bold text-white">
                  Top Performers Goodies Kit
                </h3>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                  High-quality finishers earn swag eligibility + signed Letter of Recommendation.
                </p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2 text-[11px] font-semibold text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Shirt className="h-3.5 w-3.5 text-emerald-400" />
                T-Shirt
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sticker className="h-3.5 w-3.5 text-emerald-400" />
                Stickers
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
                Notebook
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 text-cyan-400" />
                Signed LoR
              </span>
            </div>
          </div>

          {/* Card 5: 1-Click LinkedIn Certificate (span 2) */}
          <div className="md:col-span-2 rounded-3xl bg-white/[0.04] hover:bg-white/[0.07] border border-slate-800 hover:border-sky-400/50 backdrop-blur-md p-6 transition-all group flex flex-col justify-between">
            <div className="space-y-4">
              <div className="h-11 w-11 rounded-2xl bg-[#0A66C2]/25 border border-sky-400/40 text-sky-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Linkedin className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-display font-bold text-white">
                  1-Click LinkedIn Certificate
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  Add your verified credential directly to your LinkedIn Licenses &amp;
                  Certifications section with instant recruiter verification.
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between text-xs">
              <span className="font-mono font-bold text-emerald-400">KR-2026-XXXX</span>
              <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified
              </span>
            </div>
          </div>
        </div>

        {/* Program Highlights Bar */}
        <div className="rounded-2xl bg-white/[0.04] border border-slate-800 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-start sm:items-center gap-2.5 text-slate-300">
            <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong className="text-white">Built for real proof of work:</strong>{' '}
              Dual-signed Offer Letter, GitHub-verified milestones, public portfolio showcase, and
              permanent KR-2026 Certificate verification.
            </span>
          </div>
          <Link
            to="/genuine"
            className="text-emerald-400 hover:text-emerald-300 font-bold whitespace-nowrap shrink-0"
          >
            How It Works →
          </Link>
        </div>
      </div>
    </section>
  );
}
