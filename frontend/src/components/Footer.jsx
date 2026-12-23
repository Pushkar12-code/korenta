import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Mail, MessageCircle, ExternalLink, Linkedin } from 'lucide-react';
import BrandLogo from './BrandLogo';
import api from '../api/client';

const DEFAULT_WHATSAPP =
  import.meta.env.VITE_WHATSAPP_CHANNEL_URL ||
  'https://whatsapp.com/channel/0029VbDz6lk4inosisv9RQ1P';

const DOMAIN_LINKS = [
  { label: 'All 12 Domains', to: '/#domains', hash: true },
  { label: 'Web Development (Frontend)', to: '/apply?domain=web-development' },
  { label: 'Full Stack Development', to: '/apply?domain=full-stack-development' },
  { label: 'Python Programming', to: '/apply?domain=python-programming' },
  { label: 'Data Science & Analytics', to: '/apply?domain=data-science-analytics' },
  { label: 'Machine Learning & AI', to: '/apply?domain=machine-learning-ai' },
  { label: 'Cyber Security', to: '/apply?domain=cyber-security' },
  { label: 'Cloud Computing & DevOps', to: '/apply?domain=cloud-computing-devops' },
];

export default function Footer() {
  const [whatsappUrl, setWhatsappUrl] = useState(DEFAULT_WHATSAPP);

  useEffect(() => {
    let active = true;
    if (!import.meta.env.VITE_WHATSAPP_CHANNEL_URL) {
      api
        .get('/api/public-config')
        .then(({ data }) => {
          if (active && data?.whatsapp_channel_url) {
            setWhatsappUrl(data.whatsapp_channel_url);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, []);

  return (
    <footer className="no-print relative bg-[#0B1120] text-slate-300 mt-auto">
      {/* Subtle rounded emerald-to-cyan top accent line */}
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-[#0B1120] via-emerald-500 to-cyan-500 opacity-85"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        {/* Rich 5-Column Responsive Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-x-8 gap-y-10">
          {/* Column 1 — Brand Block */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-4 pr-0 lg:pr-6">
            <BrandLogo dark showLegal size="md" />
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              Built for practical skill proof. Operated by{' '}
              <strong className="text-slate-200 font-semibold">Korenta Technologies</strong>.
            </p>

            <div className="inline-flex items-center gap-2 rounded-xl bg-slate-900/90 border border-slate-800 px-3.5 py-2 text-xs text-emerald-400 font-mono">
              <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>MSME (Udyam) Registered: UDYAM-BR-03-0054937</span>
            </div>

            <div>
              <a
                href="mailto:support@korenta.online"
                className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-emerald-400 transition"
              >
                <Mail className="h-4 w-4 text-emerald-400 shrink-0" />
                support@korenta.online
              </a>
            </div>
          </div>

          {/* Column 2 — Links */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4">
              Links
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="hover:text-emerald-400 transition">
                  Home
                </Link>
              </li>
              <li>
                <a href="/#domains" className="hover:text-emerald-400 transition">
                  Domains
                </a>
              </li>
              <li>
                <a href="/#how-it-works" className="hover:text-emerald-400 transition">
                  How It Works
                </a>
              </li>
              <li>
                <Link to="/genuine" className="hover:text-emerald-400 transition">
                  Is Korenta Genuine?
                </Link>
              </li>
              <li>
                <Link to="/verify" className="hover:text-emerald-400 transition">
                  Verify Certificate
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-emerald-400 transition">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/workspace" className="hover:text-emerald-400 transition">
                  Student Workspace
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3 — Internship Domains */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4">
              Internship Domains
            </h4>
            <ul className="space-y-2.5 text-sm">
              {DOMAIN_LINKS.map((item) => (
                <li key={item.label}>
                  {item.hash ? (
                    <a href={item.to} className="hover:text-emerald-400 transition">
                      {item.label}
                    </a>
                  ) : (
                    <Link to={item.to} className="hover:text-emerald-400 transition leading-snug block">
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4 — Guides & Resources */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4">
              Guides &amp; Resources
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="/#domains" className="hover:text-emerald-400 transition leading-snug block">
                  Project Tasks &amp; Structure
                </a>
              </li>
              <li>
                <Link to="/workspace" className="hover:text-emerald-400 transition leading-snug block">
                  Build a Student Portfolio
                </Link>
              </li>
              <li>
                <Link to="/verify" className="hover:text-emerald-400 transition leading-snug block">
                  Verify Certificate
                </Link>
              </li>
              <li>
                <Link to="/workspace" className="hover:text-emerald-400 transition leading-snug block">
                  Campus Ambassador / Referrals
                </Link>
              </li>
              <li>
                <a href="/#faq" className="hover:text-emerald-400 transition leading-snug block">
                  Frequently Asked Questions
                </a>
              </li>
            </ul>
          </div>

          {/* Column 5 — Legal */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4">
              Legal
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/terms" className="hover:text-emerald-400 transition">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-emerald-400 transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/refund" className="hover:text-emerald-400 transition">
                  Refund Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-6 border-t border-slate-800/90 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© 2026 Korenta Technologies. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href="https://www.linkedin.com/company/korenta-technologies/"
              target="_blank"
              rel="noreferrer"
              aria-label="Korenta Technologies on LinkedIn"
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 border border-slate-700 hover:border-sky-400 px-3.5 py-1.5 font-semibold text-sky-400 hover:text-sky-300 transition"
            >
              <Linkedin className="h-3.5 w-3.5" />
              LinkedIn
              <ExternalLink className="h-3 w-3 opacity-75" />
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 border border-slate-700 hover:border-emerald-500 px-3.5 py-1.5 font-semibold text-emerald-400 hover:text-emerald-300 transition"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp Channel
              <ExternalLink className="h-3 w-3 opacity-75" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
