import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
  ExternalLink,
  Eye,
  FileDown,
  FileText,
  Gift,
  Github,
  Layers,
  Linkedin,
  ListChecks,
  Lock,
  MessageSquare,
  Share2,
  ShieldCheck,
  Terminal,
  ThumbsUp,
  Trophy,
  Unlock,
  X,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import DomainIcon from '../components/DomainIcon';
import SpotlightDomainCard from '../components/SpotlightDomainCard';
import WhatYouUnlockBento from '../components/WhatYouUnlockBento';
import LiveVerifyWidget from '../components/LiveVerifyWidget';

const CATEGORIES = [
  'All',
  'Development',
  'Data & AI',
  'Security & Cloud',
  'Design & Growth',
];

const MARQUEE_PILLS = [
  'Web Dev',
  'Python',
  'AI / ML',
  'Cyber Security',
  'Full Stack',
  'Cloud & DevOps',
  'Java',
  'C / C++',
  'App Dev',
  'UI/UX',
  'Digital Marketing',
  'Data Science',
  'Goodies Kit',
  'Verified Certificate',
];

const TERMINAL_MARQUEE = [
  '$ codemint apply --domain full-stack --duration 3mo',
  '✓ auto-approved → CM-OL-2026-0004.pdf generated',
  '✓ linkedin proof uploaded → 5 tasks unlocked',
  '$ git push origin capstone-project',
  '✓ review passed → CM-2026-0001 verified',
  '★ goodies eligibility unlocked',
];

const VALUE_HIGHLIGHTS = [
  {
    title: '12 Tech & Career Domains',
    subtitle: 'Web, Full Stack, AI, Security & more',
    icon: Layers,
    iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    title: '5 Real-World Tasks / Track',
    subtitle: 'Beginner to deployed capstone project',
    icon: ListChecks,
    iconBg: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  {
    title: 'Verified Certificate + ID',
    subtitle: 'Instant public CM-2026 verification',
    icon: ShieldCheck,
    iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    title: 'Top Performers Goodies Kit',
    subtitle: 'T-shirt, stickers, notebook & LoR',
    icon: Gift,
    iconBg: 'bg-[#0B1120] text-emerald-400 border-[#0B1120]',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Pick Domain & Get Offer Letter',
    desc: 'Choose from 12 tracks (1 Month or 3 Months) and instantly download your corporate Offer Letter PDF.',
    icon: FileText,
  },
  {
    number: '02',
    title: 'Share on LinkedIn & Upload Screenshot',
    desc: 'Post your offer letter with our 1-click caption, upload the screenshot, and unlock your workspace.',
    icon: Linkedin,
  },
  {
    number: '03',
    title: 'Unlock & Complete 5 Milestone Tasks',
    desc: 'Progress through Task 1 to Task 5 — from fundamentals all the way to a capstone project.',
    icon: Unlock,
  },
  {
    number: '04',
    title: 'Submit Proof → Certificate & Goodies',
    desc: 'Submit your GitHub & live demo links to earn your Verified Certificate and Goodies eligibility.',
    icon: Trophy,
  },
];

const HERO_PREVIEW_TABS = [
  { key: 'offer', label: '1. Offer Letter', shortLabel: 'Offer', progress: 25, icon: FileDown },
  { key: 'linkedin', label: '2. LinkedIn Gate', shortLabel: 'LinkedIn', progress: 50, icon: Linkedin },
  { key: 'tasks', label: '3. 5 Tasks', shortLabel: '5 Tasks', progress: 75, icon: ListChecks },
  { key: 'cert', label: '4. Verified Cert', shortLabel: 'Cert', progress: 100, icon: Award },
];

const PREVIEW_TASKS = [
  { level: 1, title: 'Semantic Developer Profile & Landing Page', status: 'done' },
  { level: 2, title: 'Interactive Pricing & Comparison UI', status: 'done' },
  { level: 3, title: 'React Task & Expense Tracker SPA', status: 'active' },
  { level: 4, title: 'Live REST API Explorer Dashboard', status: 'todo' },
  { level: 5, title: 'Capstone: Deployed SaaS Web Application', status: 'todo' },
];

const FAQ_ITEMS = [
  {
    q: 'What is included in a CodeMint virtual internship?',
    a: 'Every track includes an instant dual-signed Offer Letter PDF, real-world GitHub milestone tasks (5 core tasks for 1-Month, 5 core + 1 Capstone for 3-Month), automated and mentor review, a public portfolio page, and a verifiable CM-2026 Certificate ID.',
  },
  {
    q: 'How do students log in after applying?',
    a: 'No password to remember. Click Log In → Student Login and enter your registered Email Address + 10-digit Mobile Number.',
  },
  {
    q: 'Why do I need to share my Offer Letter on LinkedIn?',
    a: 'Sharing your milestone builds your public engineering profile and unlocks all 5 milestone tasks immediately after uploading your screenshot.',
  },
  {
    q: 'How do interns qualify for the CodeMint Goodies Kit?',
    a: 'Top performers who complete all 5 tasks with clean code, live deployments, solid documentation, and consistency are shortlisted for the exclusive CodeMint Goodies Kit plus a signed Letter of Recommendation.',
  },
  {
    q: 'How do recruiters verify my certificate?',
    a: 'Every approved certificate is assigned a unique ID (CM-2026-XXXX). Anyone can visit /verify to confirm student name, college, domain, duration, dates, and authentic status 24/7.',
  },
];

export default function LandingPage() {
  const [domains, setDomains] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedDurations, setSelectedDurations] = useState({});
  const [previewDomain, setPreviewDomain] = useState(null);
  const [heroTab, setHeroTab] = useState('offer');
  const [openFaq, setOpenFaq] = useState(0);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api
      .get('/api/domains')
      .then((res) => {
        if (active && Array.isArray(res.data)) {
          setDomains(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const filteredDomains = useMemo(() => {
    if (activeCategory === 'All') return domains;
    return domains.filter((d) => (d.category || 'Development') === activeCategory);
  }, [domains, activeCategory]);

  const categoryCounts = useMemo(() => {
    const counts = { All: domains.length };
    for (const cat of CATEGORIES.slice(1)) {
      counts[cat] = domains.filter((d) => (d.category || 'Development') === cat).length;
    }
    return counts;
  }, [domains]);

  const activeHeroMeta = HERO_PREVIEW_TABS.find((t) => t.key === heroTab) || HERO_PREVIEW_TABS[0];

  const getDurationForDomain = (slug) => selectedDurations[slug] || 30;

  const handleDomainApply = (slug, explicitDuration) => {
    const duration = explicitDuration || getDurationForDomain(slug);
    const target = isAuthenticated
      ? `/workspace?domain=${encodeURIComponent(slug)}&duration=${duration}`
      : `/apply?domain=${encodeURIComponent(slug)}&duration=${duration}`;
    navigate(target);
  };

  return (
    <div className="bg-[#FAFAFA] text-[#0B1120] overflow-x-clip">
      {/* ================= HERO SECTION (Rich Architectural Grid + Above-the-Fold + 4 Floating Cards) ================= */}
      <section className="relative overflow-hidden bg-[#FAFAFA] bg-hero-arch border-b border-slate-200/80">
        {/* Soft vignette fading architectural grid at outer edges */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_38%,rgba(250,250,250,0.88)_100%)]"
        />
        {/* Moving Emerald-to-Cyan Radial Spotlight Glow directly behind headline & workspace window */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 h-[540px] w-[860px] rounded-full bg-[radial-gradient(ellipse,rgba(16,185,129,0.22)_0%,rgba(6,182,212,0.12)_42%,transparent_72%)] blur-3xl animate-aurora-mint"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-32 right-[12%] h-[380px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(6,182,212,0.16)_0%,transparent_70%)] blur-3xl animate-aurora-cyan"
        />

        <div className="relative max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-10 sm:pt-9 sm:pb-12">
          {/* Desktop Floating Glassmorphic Micro-Cards (Left & Right Edges — zero center overlap) */}
          <div
            aria-hidden="true"
            className="hidden lg:flex items-center gap-3 absolute left-6 xl:left-10 top-14 z-20 hero-float-1 rounded-2xl bg-white/85 backdrop-blur-md border border-slate-200/90 px-4 py-3 shadow-[0_14px_34px_-16px_rgba(11,17,32,0.2)]"
          >
            <span className="h-9 w-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
              <FileDown className="h-4.5 w-4.5" />
            </span>
            <div className="leading-tight">
              <p className="text-xs font-extrabold text-[#0B1120]">Offer Letter Ready</p>
              <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                CM-OL-2026 · Auto-approved
              </p>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="hidden lg:flex items-center gap-3 absolute left-8 xl:left-12 bottom-[205px] z-20 hero-float-2 rounded-2xl bg-white/85 backdrop-blur-md border border-slate-200/90 px-4 py-3 shadow-[0_14px_34px_-16px_rgba(11,17,32,0.2)]"
          >
            <span className="h-9 w-9 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-700 flex items-center justify-center shrink-0">
              <Unlock className="h-4.5 w-4.5" />
            </span>
            <div className="leading-tight">
              <p className="text-xs font-extrabold text-[#0B1120]">LinkedIn Gate</p>
              <p className="text-[11px] font-medium text-emerald-700 mt-0.5">
                Screenshot Verified · Unlocked
              </p>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="hidden lg:flex items-center gap-3 absolute right-6 xl:right-10 top-14 z-20 hero-float-3 rounded-2xl bg-white/85 backdrop-blur-md border border-slate-200/90 px-4 py-3 shadow-[0_14px_34px_-16px_rgba(11,17,32,0.2)]"
          >
            <span className="h-9 w-9 rounded-xl bg-[#0B1120] text-emerald-400 flex items-center justify-center shrink-0">
              <ListChecks className="h-4.5 w-4.5" />
            </span>
            <div className="leading-tight">
              <p className="text-xs font-extrabold text-[#0B1120]">5 Tasks Track</p>
              <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                GitHub + Live Demo Proof
              </p>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="hidden lg:flex items-center gap-3 absolute right-8 xl:right-12 bottom-[205px] z-20 hero-float-4 rounded-2xl bg-white/85 backdrop-blur-md border border-emerald-200/90 px-4 py-3 shadow-[0_14px_34px_-16px_rgba(16,185,129,0.22)]"
          >
            <span className="h-9 w-9 rounded-xl bg-emerald-500 text-[#0B1120] flex items-center justify-center shrink-0">
              <Coins className="h-4.5 w-4.5" />
            </span>
            <div className="leading-tight">
              <p className="text-xs font-extrabold text-[#0B1120]">Earn &amp; Lead</p>
              <p className="text-[11px] font-medium text-emerald-700 mt-0.5">
                Cash Rewards + Campus Lead Cert
              </p>
            </div>
          </div>

          {/* Tighter Above-the-Fold Editorial Header */}
          <div className="relative z-10 max-w-2xl xl:max-w-3xl mx-auto text-center space-y-4">
            <div className="hero-enter hero-enter-1 inline-flex items-center gap-2 rounded-full bg-white/95 backdrop-blur-md border border-emerald-200/90 px-4 py-1.5 text-[11px] sm:text-xs font-bold text-[#0B1120] shadow-[0_4px_20px_-6px_rgba(16,185,129,0.32)]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              CodeMint Technologies • MSME Registered • Cohort Live
            </div>

            <h1 className="hero-enter hero-enter-2 font-display text-[38px] sm:text-[52px] lg:text-[60px] font-extrabold tracking-[-0.045em] leading-[1.03] text-[#0B1120]">
              Ship real code.
              <br />
              Earn <span className="text-mint-gradient-glow">verifiable proof.</span>
            </h1>

            <p className="hero-enter hero-enter-3 text-sm sm:text-[17px] text-slate-600 max-w-2xl mx-auto leading-relaxed">
              <strong className="font-semibold text-[#0B1120]">12 domains</strong> ·{' '}
              <strong className="font-semibold text-[#0B1120]">1 &amp; 3 Month tracks</strong> ·{' '}
              <strong className="font-semibold text-[#0B1120]">Real GitHub proof</strong> ·{' '}
              <strong className="font-semibold text-emerald-700">Verifiable Certificate</strong>
            </p>

            <div className="hero-enter hero-enter-4 flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                to="/apply"
                className="btn-obsidian-glow group inline-flex items-center gap-2 rounded-xl bg-[#0B1120] px-6 py-3 text-sm font-bold text-white hover:-translate-y-0.5 transition-all"
              >
                Apply Now
                <ArrowRight className="h-4 w-4 text-emerald-400 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-white/95 border border-slate-300 hover:border-[#0B1120] hover:bg-slate-50 px-6 py-3 text-sm font-bold text-[#0B1120] hover:-translate-y-0.5 transition-all shadow-sm"
              >
                Open Workspace
              </Link>
            </div>
          </div>

          {/* ================= INTERACTIVE 4-TAB WORKSPACE PREVIEW WINDOW (ABOVE THE FOLD) ================= */}
          <div className="hero-enter hero-enter-5 relative z-10 mt-7 sm:mt-8 max-w-4xl mx-auto">
            <div className="rounded-2xl bg-[#0B1120] border border-slate-800 shadow-[0_28px_72px_-26px_rgba(11,17,32,0.58),0_0_0_1px_rgba(16,185,129,0.14)] overflow-hidden">
              {/* Browser Header with Pulsing Live Cohort Badge */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 bg-[#111827] border-b border-slate-800">
                <div className="flex items-center gap-2 shrink-0">
                  <span className="h-3 w-3 rounded-full bg-rose-500/80" />
                  <span className="h-3 w-3 rounded-full bg-amber-400/80" />
                  <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
                </div>

                <div className="hidden md:flex items-center gap-2 rounded-md bg-[#0B1120] border border-slate-800 px-3 py-1 text-[11px] font-mono text-slate-400 min-w-0">
                  <Lock className="h-3 w-3 text-emerald-400 shrink-0" />
                  <span className="truncate">app.codemint.in/workspace</span>
                </div>

                <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-3 py-1 text-[10px] sm:text-[11px] font-bold text-emerald-300 shrink-0 whitespace-nowrap">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                  </span>
                  Live Cohort Active • 1 &amp; 3 Month Tracks
                </div>
              </div>

              {/* Clickable 4-Step Interactive Tab Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-slate-800 bg-[#0F172A]">
                {HERO_PREVIEW_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = heroTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setHeroTab(tab.key)}
                      className={`flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold transition-all ${
                        active
                          ? 'active-tab-shimmer bg-emerald-500/12 text-emerald-300'
                          : 'text-slate-400 hover:text-white hover:bg-white/[0.03] border-b-2 border-transparent'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="hidden sm:inline truncate">{tab.label}</span>
                      <span className="sm:hidden truncate">{tab.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* Animated Emerald Progress Bar */}
              <div className="h-1 w-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 transition-all duration-500 ease-out"
                  style={{ width: `${activeHeroMeta.progress}%` }}
                />
              </div>

              {/* Dynamic Preview Content */}
              <div className="p-5 sm:p-6 min-h-[225px] bg-gradient-to-b from-[#0B1120] to-[#0F172A]/80">
                {heroTab === 'offer' && (
                  <div key="offer" className="panel-fade-in grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                    <div className="md:col-span-7 bg-white text-[#0B1120] rounded-xl p-5 border border-slate-200 shadow-lg space-y-2.5">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                        <span className="font-display font-extrabold text-xs">
                          Code<span className="text-emerald-600">Mint</span>{' '}
                          <span className="text-slate-400 font-semibold">TECHNOLOGIES</span>
                        </span>
                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          MSME Registered
                        </span>
                      </div>
                      <p className="text-xs font-extrabold tracking-wide text-[#0B1120]">
                        INTERNSHIP OFFER LETTER ·{' '}
                        <span className="font-mono text-emerald-700">CM-OL-2026-0004</span>
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Congratulations! You have been selected as a{' '}
                        <strong>Full Stack Development Intern</strong> at CodeMint Technologies.
                        Top performers qualify for our exclusive <strong>Goodies Kit</strong> &amp;{' '}
                        <strong>Letter of Recommendation</strong>.
                      </p>
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-semibold text-slate-500">
                        <span>Pushkar Kumar · Founder</span>
                        <span>Meraj Fathima · CEO</span>
                      </div>
                    </div>

                    <div className="md:col-span-5 space-y-3">
                      <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                        Step 1 of 4 · 25%
                      </p>
                      <h3 className="text-xl font-display font-bold text-white">
                        Instant Auto-Approved Offer Letter
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        Submit the 60-second Apply form and immediately receive your dual-signed PDF
                        + confirmation email. No waiting queue.
                      </p>
                      <button
                        type="button"
                        onClick={() => setHeroTab('linkedin')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-4 py-2 text-xs font-bold text-[#0B1120] transition"
                      >
                        Next: LinkedIn Gate →
                      </button>
                    </div>
                  </div>
                )}

                {heroTab === 'linkedin' && (
                  <div key="linkedin" className="panel-fade-in grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                    <div className="md:col-span-7 space-y-3">
                      <div className="rounded-xl bg-[#0F172A] border border-slate-700 p-4 font-mono text-xs text-slate-300 leading-relaxed">
                        &quot;Excited to start my{' '}
                        <span className="text-emerald-400">Full Stack Internship</span> at{' '}
                        <strong className="text-white">@CodeMint Technologies</strong>! Shipping 5
                        real-world projects in public.{' '}
                        <span className="text-cyan-400">#CodeMint #BuildInPublic</span>&quot;
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 border border-emerald-500/35 px-4 py-3 text-xs">
                        <span className="text-emerald-300 font-semibold inline-flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          Screenshot uploaded · Task 1–5 unlocked
                        </span>
                        <span className="font-mono text-[10px] font-bold text-emerald-400">
                          OK
                        </span>
                      </div>
                    </div>

                    <div className="md:col-span-5 space-y-3">
                      <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">
                        Step 2 of 4 · 50%
                      </p>
                      <h3 className="text-xl font-display font-bold text-white">
                        1-Click LinkedIn Onboarding
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        Copy the pre-written caption, share your Offer Letter on LinkedIn, and
                        upload the screenshot to unlock all 5 milestone tasks right away.
                      </p>
                      <button
                        type="button"
                        onClick={() => setHeroTab('tasks')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-4 py-2 text-xs font-bold text-[#0B1120] transition"
                      >
                        Next: 5 Milestone Tasks →
                      </button>
                    </div>
                  </div>
                )}

                {heroTab === 'tasks' && (
                  <div key="tasks" className="panel-fade-in grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                    <div className="md:col-span-7 space-y-2">
                      {PREVIEW_TASKS.map((t) => (
                        <div
                          key={t.level}
                          className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/90 border border-slate-800 px-3.5 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                t.status === 'done'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : t.status === 'active'
                                    ? 'bg-cyan-500/20 text-cyan-300'
                                    : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              T{t.level}
                            </span>
                            <span className="text-slate-200 truncate font-medium">{t.title}</span>
                          </div>
                          <span
                            className={`text-[10px] font-bold shrink-0 ${
                              t.status === 'done'
                                ? 'text-emerald-400'
                                : t.status === 'active'
                                  ? 'text-cyan-400'
                                  : 'text-slate-500'
                            }`}
                          >
                            {t.status === 'done'
                              ? 'Done'
                              : t.status === 'active'
                                ? 'Active'
                                : 'Open'}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="md:col-span-5 space-y-3">
                      <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                        Step 3 of 4 · 75%
                      </p>
                      <h3 className="text-xl font-display font-bold text-white">
                        Ship 5 Real-World Tasks
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        Progress from fundamentals (Task 1) to a live deployed capstone (Task 5),
                        then submit your GitHub repo &amp; live demo URL.
                      </p>
                      <button
                        type="button"
                        onClick={() => setHeroTab('cert')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-4 py-2 text-xs font-bold text-[#0B1120] transition"
                      >
                        Next: Verified Cert →
                      </button>
                    </div>
                  </div>
                )}

                {heroTab === 'cert' && (
                  <div key="cert" className="panel-fade-in grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                    <div className="md:col-span-7 rounded-xl bg-gradient-to-br from-emerald-500/15 via-slate-900 to-cyan-500/15 border border-emerald-400/40 p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                            CodeMint Technologies · Verified
                          </p>
                          <p className="mt-1 font-display text-lg font-extrabold text-white">
                            Certificate of Completion
                          </p>
                          <p className="text-xs text-slate-300">
                            Awarded to <strong className="text-white">Aarav Mehta</strong>
                          </p>
                        </div>
                        <span className="font-mono text-xs font-bold bg-[#0B1120] border border-emerald-400/40 text-emerald-300 px-2.5 py-1 rounded-full shrink-0">
                          CM-2026-0001
                        </span>
                      </div>
                      <div className="pt-3 border-t border-slate-700/80 flex flex-wrap gap-2 text-[11px] font-bold">
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 text-emerald-300 px-2.5 py-1">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Publicly Verified
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#0A66C2] text-white px-2.5 py-1">
                          <Linkedin className="h-3.5 w-3.5" />
                          Add to LinkedIn
                        </span>
                      </div>
                    </div>

                    <div className="md:col-span-5 space-y-3">
                      <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                        Step 4 of 4 · 100%
                      </p>
                      <h3 className="text-xl font-display font-bold text-white">
                        Mint Proof &amp; Share Instantly
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        Get your dual-signed PDF Certificate, public `/u/your-name` portfolio, and
                        1-click LinkedIn license link.
                      </p>
                      <Link
                        to={isAuthenticated ? '/workspace' : '/apply'}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-4 py-2 text-xs font-bold text-[#0B1120] transition"
                      >
                        Apply Now →
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Value Highlights Bar (No Raw Stats) */}
          <div
            id="about"
            className="mt-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
          >
            {VALUE_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="group flex items-center gap-3.5 rounded-2xl bg-white border border-slate-200 px-5 py-4 shadow-sm hover:border-emerald-400 hover:-translate-y-0.5 transition-all"
                >
                  <div
                    className={`h-11 w-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${item.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-display font-bold text-[#0B1120] leading-snug">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">{item.subtitle}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= DUAL-TRACK MARQUEE + LIVE TERMINAL STRIP ================= */}
      <section className="marquee-wrap bg-[#0B1120] border-b border-slate-800 py-4 space-y-2.5 overflow-hidden select-none">
        {/* Track 1: 12 Domains + Perks Pill Badges */}
        <div className="marquee-track items-center gap-3">
          {[...MARQUEE_PILLS, ...MARQUEE_PILLS].map((item, idx) => (
            <span
              key={`pill-${item}-${idx}`}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold whitespace-nowrap ${
                item === 'Verified Certificate' || item === 'Goodies Kit'
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  : 'bg-white/[0.05] border-slate-700/80 text-slate-100'
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {item}
            </span>
          ))}
        </div>

        {/* Track 2: Live Code / Terminal Stream (reverse direction) */}
        <div className="marquee-track-reverse items-center gap-4">
          {[...TERMINAL_MARQUEE, ...TERMINAL_MARQUEE].map((line, idx) => (
            <span
              key={`term-${idx}`}
              className="inline-flex items-center gap-2 font-mono text-[11px] text-slate-400 whitespace-nowrap"
            >
              <Terminal className="h-3 w-3 text-cyan-400 shrink-0" />
              <span className={line.startsWith('✓') ? 'text-emerald-400/90' : line.startsWith('★') ? 'text-cyan-300' : 'text-slate-300'}>
                {line}
              </span>
              <span className="text-slate-700 px-1">|</span>
            </span>
          ))}
        </div>
      </section>

      {/* ================= 12 INTERACTIVE SPOTLIGHT DOMAIN CARDS ================= */}
      <section id="domains" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-600 mb-2">
              Choose Your Track
            </p>
            <h2 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-[#0B1120]">
              Explore <span className="text-mint-gradient">{domains.length || 12} domains</span>
            </h2>
            <p className="mt-3 text-slate-600 max-w-2xl">
              Every track features <strong>5 escalating milestone tasks</strong>, flexible{' '}
              <strong>1 Month • 3 Months</strong> timelines, and instant Offer Letter generation.
            </p>
          </div>
          <Link
            to="/verify"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B1120] hover:text-emerald-600 transition shrink-0"
          >
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Verify a certificate →
          </Link>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2 mb-10">
          {CATEGORIES.map((category) => {
            const active = activeCategory === category;
            const count = categoryCounts[category] ?? 0;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold border transition hover:-translate-y-0.5 ${
                  active
                    ? 'bg-[#0B1120] text-white border-[#0B1120] shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-400 hover:text-[#0B1120]'
                }`}
              >
                {category}
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    active ? 'bg-emerald-500 text-[#0B1120]' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* 12 Spotlight + Subtle 3D Tilt Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDomains.map((domain, idx) => {
            const duration = getDurationForDomain(domain.slug);
            return (
              <SpotlightDomainCard key={domain.slug} delayMs={Math.min(idx * 45, 360)}>
                <article className="p-6 h-full flex flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="h-11 w-11 rounded-xl bg-[#0B1120] group-hover:bg-[#059669] text-emerald-400 group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                      <DomainIcon name={domain.icon_name} className="h-5 w-5" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                      <Clock className="h-3 w-3" />
                      1 Month • 3 Months
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-display font-bold text-[#0B1120] leading-snug">
                    {domain.title}
                  </h3>
                  <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {domain.category || 'Development'} · 5 Tasks
                  </p>

                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                    {domain.short_description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {domain.skills?.slice(0, 4).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-slate-100 border border-slate-200/70 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setPreviewDomain(domain)}
                    className="mt-5 w-full inline-flex items-center justify-between rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 px-4 py-2.5 text-xs font-semibold text-[#0B1120] transition"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Eye className="h-3.5 w-3.5 text-emerald-600" />
                      Preview 5 Tasks
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                  </button>

                  <div className="mt-auto pt-4 flex items-center justify-between gap-2.5">
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                      {[
                        { days: 30, label: '1 Mo' },
                        { days: 90, label: '3 Mo' },
                      ].map((opt) => (
                        <button
                          key={opt.days}
                          type="button"
                          onClick={() =>
                            setSelectedDurations((prev) => ({ ...prev, [domain.slug]: opt.days }))
                          }
                          className={`rounded-md px-3 py-1.5 text-[11px] font-bold transition ${
                            duration === opt.days
                              ? 'bg-white text-[#0B1120] shadow-sm'
                              : 'text-slate-500 hover:text-[#0B1120]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDomainApply(domain.slug)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B1120] group-hover:bg-[#059669] px-4 py-2 text-xs font-bold text-white transition-colors"
                    >
                      Apply Now
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              </SpotlightDomainCard>
            );
          })}
        </div>
      </section>

      {/* ================= HIGH-IMPACT DARK BENTO GRID: WHAT YOU UNLOCK ================= */}
      <WhatYouUnlockBento isAuthenticated={isAuthenticated} />

      {/* ================= LINKEDIN SOCIAL PROOF SECTION ================= */}
      <section className="bg-white border-b border-slate-200 py-20 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 border border-cyan-200 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-cyan-700">
                <Linkedin className="h-3.5 w-3.5" />
                LinkedIn-Ready Proof
              </span>
              <h2 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-[#0B1120]">
                Credentials built to stand out to recruiters.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Every Offer Letter and Certificate issued by CodeMint Technologies features dual
                executive signatures and a permanent public verification ID recruiters can confirm
                in seconds.
              </p>

              <ul className="space-y-3 text-sm text-slate-700 font-medium pt-1">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                  1-click copy caption when sharing your Offer Letter
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                  Public portfolio at{' '}
                  <span className="font-mono text-xs bg-slate-50 border border-slate-200 px-2 py-0.5 rounded">
                    /u/your-name
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                  MSME Registered (Udyam) corporate letterhead
                </li>
              </ul>

              <Link
                to="/verify?id=CM-2026-0001"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B1120] hover:bg-[#059669] text-white px-5 py-2.5 text-xs font-bold hover:-translate-y-0.5 transition"
              >
                Inspect Live Sample (CM-2026-0001)
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="lg:col-span-7">
              <div className="mx-auto max-w-xl rounded-2xl bg-white border border-slate-200 shadow-card overflow-hidden">
                <div className="p-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-full bg-gradient-to-br from-[#0B1120] to-emerald-700 text-white font-display font-extrabold text-sm flex items-center justify-center">
                      AM
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#0B1120]">Aarav Mehta</p>
                      <p className="text-[11px] text-slate-500">
                        CS Undergrad • Web Dev Intern @ CodeMint Technologies
                      </p>
                    </div>
                  </div>
                  <span className="h-8 w-8 rounded-lg bg-[#0A66C2] text-white flex items-center justify-center shrink-0">
                    <Linkedin className="h-4 w-4" />
                  </span>
                </div>

                <div className="px-5 pb-4 text-xs sm:text-sm text-slate-700 leading-relaxed space-y-2">
                  <p>
                    Thrilled to earn my Verified Certificate in{' '}
                    <strong>Web Development (Frontend)</strong> from{' '}
                    <strong>CodeMint Technologies</strong> after completing all 5 hands-on project
                    tasks!
                  </p>
                  <p className="text-[#0A66C2] font-medium">
                    #CodeMint #CodeMintTechnologies #VirtualInternship #BuildInPublic
                  </p>
                </div>

                <div className="mx-5 mb-5 rounded-xl bg-[#0B1120] p-5 text-white border border-slate-800 relative overflow-hidden">
                  <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-emerald-500/20 blur-2xl" />
                  <div className="relative flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                        CodeMint Technologies · Verified Credential
                      </p>
                      <p className="mt-2 font-display text-lg sm:text-xl font-extrabold">
                        Certificate of Completion
                      </p>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Awarded to <strong className="text-white">Aarav Mehta</strong> · 1 Month
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 text-[10px] font-bold text-emerald-300 shrink-0">
                      <ShieldCheck className="h-3 w-3" />
                      Verified
                    </span>
                  </div>
                  <div className="relative mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Dual-signed: Founder &amp; CEO</span>
                    <span className="font-mono font-bold text-emerald-400">CM-2026-0001</span>
                  </div>
                </div>

                <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-around text-xs font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <ThumbsUp className="h-4 w-4" />
                    Like
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquare className="h-4 w-4" />
                    Comment
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Share2 className="h-4 w-4" />
                    Share
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24">
        <div className="max-w-2xl mb-14">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-600 mb-2">
            How It Works
          </p>
          <h2 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-[#0B1120]">
            Four simple steps from offer letter to verified proof.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOW_IT_WORKS_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col hover:border-emerald-400 hover:-translate-y-1 transition-all"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="h-11 w-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xl font-bold text-slate-300">{step.number}</span>
                </div>
                <h3 className="text-base sm:text-lg font-display font-bold text-[#0B1120] leading-snug">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================= FAQ & TRUST SECTION ================= */}
      <section id="faq" className="bg-white border-t border-b border-slate-200 py-20 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700">
              Trust &amp; FAQ
            </span>
            <h2 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-[#0B1120]">
              Questions? We&apos;ve got clear answers.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Transparent rules, instant auto-approval, real GitHub proof, and permanent public
              verification.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3 rounded-xl bg-slate-50 border border-slate-200 p-4">
                <BadgeCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#0B1120]">MSME Registered (Udyam)</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Official letterhead on every Offer Letter (
                    <span className="font-mono font-semibold text-[#0B1120]">CM-OL-2026-XXXX</span>).
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-slate-50 border border-slate-200 p-4">
                <Github className="h-5 w-5 text-[#0B1120] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#0B1120]">5-Task Proof Review</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Certificates unlock after your GitHub repo and live demo pass evaluation.
                  </p>
                </div>
              </div>
            </div>

            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:underline pt-1"
            >
              Still have a question? Contact us →
            </Link>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className={`rounded-2xl border transition ${
                    isOpen
                      ? 'bg-white border-emerald-300 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="font-display font-bold text-sm sm:text-base text-[#0B1120]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 text-slate-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-emerald-600' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= INTERACTIVE LIVE VERIFICATION WIDGET ================= */}
      <LiveVerifyWidget />

      {/* ================= FINAL CTA BANNER ================= */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="shimmer-mint rounded-3xl bg-[#0B1120] border border-slate-800 px-6 py-12 sm:px-12 sm:py-14 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-8 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute right-0 top-0 h-full w-1/2 bg-[radial-gradient(circle_at_right,rgba(16,185,129,0.22),transparent_65%)] pointer-events-none"
          />
          <div className="relative max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-emerald-400">
              CodeMint Technologies · MSME Registered
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-extrabold tracking-tight">
              Ship real code. Mint your proof today.
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-300">
              Apply in 60 seconds, get instant auto-approval, and receive your dual-signed Offer
              Letter PDF immediately.
            </p>
          </div>
          <div className="relative flex flex-wrap gap-3">
            <Link
              to="/apply"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-6 py-3.5 text-sm font-bold text-[#0B1120] transition shadow-md hover:-translate-y-0.5"
            >
              Apply Now
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-600 hover:border-white px-6 py-3.5 text-sm font-semibold text-white transition"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>

      {/* ================= INTERACTIVE "PREVIEW 5 TASKS" MODAL ================= */}
      {previewDomain && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/70 backdrop-blur-sm p-4"
          onClick={() => setPreviewDomain(null)}
        >
          <div
            className="panel-fade-in w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B1120] text-white px-6 py-5 flex items-start justify-between gap-4 border-b border-slate-800">
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-400 flex items-center justify-center shrink-0">
                  <DomainIcon name={previewDomain.icon_name} className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                    {previewDomain.category} · 5 Milestone Tasks
                  </span>
                  <h3 className="text-xl font-display font-extrabold leading-tight">
                    {previewDomain.title}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setPreviewDomain(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition"
                aria-label="Close task preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3 bg-slate-50">
              {previewDomain.tasks?.map((task) => (
                <div
                  key={task.level}
                  className="bg-white rounded-xl border border-slate-200 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 px-2.5 py-0.5 text-[11px] font-bold">
                      Task {task.level}
                      {task.level === 5 && ' · Capstone'}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      ~{task.estimated_hours} hrs
                    </span>
                  </div>
                  <h4 className="font-display font-bold text-sm sm:text-base text-[#0B1120]">
                    {task.title}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{task.description}</p>
                </div>
              ))}
            </div>

            <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-500 font-medium">
                1 Month (5 Core Tasks) or 3 Months (5 Core + 1 Capstone)
              </p>
              <button
                type="button"
                onClick={() => {
                  const slug = previewDomain.slug;
                  setPreviewDomain(null);
                  handleDomainApply(slug, getDurationForDomain(slug));
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#059669] hover:bg-[#047857] px-5 py-2.5 text-xs font-bold text-white transition shadow-sm"
              >
                Apply in {previewDomain.title.split('(')[0].trim()}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
