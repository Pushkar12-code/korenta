import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Send,
  ShieldCheck,
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import WhatsAppButton from '../components/WhatsAppButton';

const TOPICS = [
  'Internship Query',
  'Certificate Verification',
  'Goodies Kit',
  'Technical Issue',
  'Collaboration',
];

const LEADERSHIP = [
  {
    initials: 'PK',
    name: 'Pushkar Kumar',
    role: 'Founder, Korenta Technologies',
    note: 'Engineering, task tracks & technical mentorship',
    gradient: 'from-emerald-500 to-teal-500',
  },
  {
    initials: 'MF',
    name: 'Meraj Fathima',
    role: 'CHRO, Korenta Technologies',
    note: 'Operations, cohorts, verification & partnerships',
    gradient: 'from-cyan-500 to-sky-500',
  },
];

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: 'Internship Query',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedData, setSubmittedData] = useState(null);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/api/contact', form);
      setSubmittedData(data);
      setForm({
        name: '',
        email: '',
        subject: 'Internship Query',
        message: '',
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not send your message. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAFAFA] bg-dot-matrix pb-20">
      {/* Header Band */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-white/80 backdrop-blur-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-[620px] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.14)_0%,rgba(6,182,212,0.06)_48%,transparent_72%)] blur-2xl"
        />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 text-center space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Korenta Technologies • Support Desk
          </div>
          <h1 className="text-3xl sm:text-5xl font-display font-extrabold tracking-tight text-[#0B1120]">
            Contact <span className="text-mint-gradient">our team.</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
            Have a question about an internship domain, LinkedIn verification, certificate ID, or
            the Top Performers Goodies Kit? We&apos;re here to help.
          </p>
        </div>
      </section>

      {/* Crisp Two-Column Layout */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Leadership & Direct Support */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card space-y-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-600">
                Leadership
              </p>
              <h2 className="mt-1 text-lg font-display font-bold text-[#0B1120]">
                Korenta Technologies
              </h2>
            </div>

            <div className="space-y-3">
              {LEADERSHIP.map((person) => (
                <div
                  key={person.name}
                  className="flex items-start gap-3.5 rounded-xl bg-slate-50 border border-slate-200/80 p-4"
                >
                  <div
                    className={`h-11 w-11 rounded-xl bg-gradient-to-br ${person.gradient} text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0 shadow-sm`}
                  >
                    {person.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm text-[#0B1120]">{person.name}</p>
                    <p className="text-xs font-semibold text-emerald-700">{person.role}</p>
                    <p className="text-xs text-slate-500 mt-1 leading-snug">{person.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#0B1120] text-white rounded-2xl border border-slate-800 p-6 shadow-card space-y-5">
            <h3 className="font-display font-bold text-base">Direct Support Details</h3>

            <ul className="space-y-3.5 text-sm">
              <li className="flex items-center gap-3">
                <span className="h-9 w-9 rounded-lg bg-emerald-500/15 border border-emerald-400/25 text-emerald-400 flex items-center justify-center shrink-0">
                  <Mail className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                    Email
                  </p>
                  <a
                    href="mailto:support@korenta.online"
                    className="font-semibold text-white hover:text-emerald-400 transition"
                  >
                    support@korenta.online
                  </a>
                </div>
              </li>

              <li className="flex items-center gap-3">
                <span className="h-9 w-9 rounded-lg bg-cyan-500/15 border border-cyan-400/25 text-cyan-400 flex items-center justify-center shrink-0">
                  <Clock className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                    Response Time
                  </p>
                  <p className="font-semibold text-white">Within 24 hours</p>
                </div>
              </li>

              <li className="flex items-center gap-3">
                <span className="h-9 w-9 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center shrink-0">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                    Location
                  </p>
                  <p className="font-semibold text-white">India (100% Remote / Virtual)</p>
                </div>
              </li>
            </ul>

            <a
              href="https://whatsapp.com/channel/0029VbDz6lk4inosisv9RQ1P"
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0B1120] px-4 py-3 text-sm font-bold transition"
            >
              <MessageCircle className="h-4 w-4" />
              Join Official WhatsApp Channel
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Right Column: Working Contact Form */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-card">
            <h2 className="text-xl font-display font-bold text-[#0B1120]">Send us a message</h2>
            <p className="text-sm text-slate-600 mt-1">
              Your query goes straight to our Admin Review desk for the Founder &amp; CHRO.
            </p>

            {submittedData ? (
              <div className="mt-6 rounded-2xl bg-emerald-50 border border-emerald-200 p-6 space-y-4">
                <div className="flex items-start gap-3.5">
                  <div className="h-11 w-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-emerald-950 text-lg">
                      Message Received!
                    </h3>
                    <p className="text-sm text-emerald-800 mt-1 leading-relaxed">
                      Thanks, <strong>{submittedData.name}</strong>! Your inquiry regarding{' '}
                      <strong>{submittedData.subject}</strong> has been logged successfully (Ref #
                      {submittedData.id}). Our team will reply to{' '}
                      <strong>{submittedData.email}</strong> within 24 hours.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmittedData(null)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-bold text-white transition"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                {error && (
                  <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
                    <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#0B1120] mb-1.5">
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={form.name}
                      onChange={handleChange('name')}
                      placeholder="e.g., Rohan Kulkarni"
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[#0B1120] mb-1.5">
                      Email Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={handleChange('email')}
                      placeholder="you@college.edu"
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0B1120] mb-1.5">
                    Subject / Topic <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={form.subject}
                    onChange={handleChange('subject')}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    {TOPICS.map((topic) => (
                      <option key={topic} value={topic}>
                        {topic}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0B1120] mb-1.5">
                    Message <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={5}
                    required
                    minLength={5}
                    value={form.message}
                    onChange={handleChange('message')}
                    placeholder="Share your Certificate ID, Enrollment Ref, or question so we can help you quickly..."
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1120] hover:bg-[#059669] disabled:opacity-60 px-6 py-3.5 text-sm font-bold text-white transition shadow-sm"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending message...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Submit Message
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
      <WhatsAppButton />
    </div>
  );
}
