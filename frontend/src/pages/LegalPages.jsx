import { Link, useLocation } from 'react-router-dom';
import { FileText, Shield, RefreshCw, Mail } from 'lucide-react';

const LEGAL_TABS = [
  { to: '/terms', label: 'Terms & Conditions', icon: FileText },
  { to: '/privacy', label: 'Privacy Policy', icon: Shield },
  { to: '/refund', label: 'Refund Policy', icon: RefreshCw },
];

function LegalLayout({ badge, title, updated, children }) {
  const { pathname } = useLocation();

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAFAFA] bg-dot-matrix pb-20">
      <section className="bg-white border-b border-slate-200/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
            {badge}
          </span>
          <h1 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-[#0B1120]">
            {title}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Effective Date: {updated} • CodeMint Technologies (support@codemint.in)
          </p>

          {/* Switcher between legal docs */}
          <div className="flex flex-wrap gap-2 pt-2">
            {LEGAL_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = pathname === tab.to;
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold border transition ${
                    active
                      ? 'bg-[#0B1120] text-white border-[#0B1120]'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-emerald-400 hover:text-[#0B1120]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <div className="bg-white rounded-2xl border border-slate-200 p-7 sm:p-10 shadow-card space-y-7 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
          {children}

          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-4 w-4 text-emerald-600" />
              Questions? Contact{' '}
              <a
                href="mailto:support@codemint.in"
                className="font-semibold text-emerald-700 hover:underline"
              >
                support@codemint.in
              </a>
            </span>
            <Link to="/contact" className="font-bold text-[#0B1120] hover:text-emerald-700">
              Open Contact Page →
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="space-y-2.5">
      <h2 className="text-lg font-display font-bold text-[#0B1120]">{title}</h2>
      <div className="space-y-2 text-slate-600">{children}</div>
    </section>
  );
}

export function TermsPage() {
  return (
    <LegalLayout
      badge="Legal Documentation"
      title="Terms & Conditions"
      updated="December 2026"
    >
      <p>
        By accessing or enrolling in a virtual internship on <strong>CodeMint Technologies</strong>{' '}
        (<code>codemint.in</code>), you agree to the following simple and transparent terms.
      </p>

      <Section title="1. Free Virtual Internship Program">
        <p>
          CodeMint virtual internships are self-paced, unpaid, project-based learning programs
          available in <strong>1 Month (30 Days)</strong> and <strong>3 Months (90 Days)</strong>{' '}
          durations. Base enrollment, Offer Letter PDF generation, task review, and digital
          Certificate issuance are completely free (₹0).
        </p>
      </Section>

      <Section title="2. Original Project Submissions">
        <p>
          All code, design files, reports, and live deployments submitted for the 5 milestone tasks
          must be your own original work. Plagiarized repositories, broken links, or fabricated
          proof may result in rejection with revision feedback or disqualification from certification
          and goodies eligibility.
        </p>
      </Section>

      <Section title="3. LinkedIn Onboarding Task">
        <p>
          To unlock the 5 assigned milestone tasks inside your Student Workspace, interns are asked
          to share their CodeMint Offer Letter on LinkedIn and upload a screenshot of the post.
          Uploaded screenshots are reviewed solely to confirm onboarding completion.
        </p>
      </Section>

      <Section title="4. Certificate Issuance & Public Verification">
        <p>
          A uniquely numbered Certificate of Completion (<code>CM-2026-XXXX</code>) is issued only
          after our review team approves your submitted GitHub repository and live demo URLs.
          Approved certificates remain publicly verifiable on <code>/verify</code>.
        </p>
      </Section>

      <Section title="5. Optional Paid Upgrades & Top Performers Goodies">
        <p>
          Optional add-ons (such as Fast-Track 24h Review, Pro Career Bundle, or Printed Certificate
          + Goodies Pack) are strictly voluntary and never required to complete the internship or
          receive your digital certificate. Free Goodies Kits for top performers are awarded at
          CodeMint Technologies&apos; discretion based on project quality and consistency.
        </p>
      </Section>

      <Section title="6. Account Usage">
        <p>
          Students log in using their registered Email Address and 10-digit Mobile Number. Please
          ensure your submitted name and college details are accurate, as they appear directly on
          your official Offer Letter and Certificate.
        </p>
      </Section>
    </LegalLayout>
  );
}

export function PrivacyPage() {
  return (
    <LegalLayout badge="Data Protection" title="Privacy Policy" updated="December 2026">
      <p>
        <strong>CodeMint Technologies</strong> respects your privacy. This policy explains what
        information we collect, how we use it, and how we protect your data.
      </p>

      <Section title="1. Information We Collect">
        <p>When you apply or contact us, we may collect:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Full name, email address, 10-digit mobile number, gender, and city/state</li>
          <li>Academic details (college/university name, degree &amp; branch, year/semester)</li>
          <li>Optional profile links (GitHub URL, LinkedIn URL) and referral source/code</li>
          <li>LinkedIn onboarding screenshots and submitted project proof links</li>
          <li>Messages submitted through the <code>/contact</code> form</li>
        </ul>
      </Section>

      <Section title="2. How We Use Your Data">
        <ul className="list-disc pl-5 space-y-1">
          <li>To auto-enroll you, issue your Offer Letter PDF, and send confirmation emails</li>
          <li>To authenticate your Student Workspace login (Email + Mobile Number)</li>
          <li>To evaluate your 5 milestone project tasks and issue verified certificates</li>
          <li>To power public verification on <code>/verify</code> and your optional <code>/u/:username</code> portfolio</li>
          <li>To respond to support inquiries and process voluntary upgrade requests</li>
        </ul>
      </Section>

      <Section title="3. Zero Third-Party Data Selling">
        <p>
          We do <strong>not</strong> sell, rent, or trade your personal information (email, mobile
          number, or college details) to third-party advertisers or data brokers.
        </p>
      </Section>

      <Section title="4. Publicly Visible Information">
        <p>
          Your mobile number and email address are never displayed publicly on{' '}
          <code>/verify</code> or <code>/u/:username</code>. Public verification displays only
          credential metadata (student name, college, domain, duration, dates, issue date, and
          Certificate ID).
        </p>
      </Section>

      <Section title="5. Data Correction or Deletion">
        <p>
          To request corrections to your name/college details or deletion of your account data,
          email <a href="mailto:support@codemint.in" className="text-emerald-700 font-semibold hover:underline">support@codemint.in</a>{' '}
          from your registered email address.
        </p>
      </Section>
    </LegalLayout>
  );
}

export function RefundPage() {
  return (
    <LegalLayout badge="Billing & Upgrades" title="Refund Policy" updated="December 2026">
      <p>
        Transparency matters to us. Please read our straightforward policy regarding program fees
        and voluntary upgrades at <strong>CodeMint Technologies</strong>.
      </p>

      <Section title="1. Core Internship & Digital Certificate Are ₹0 Free">
        <p>
          The core CodeMint virtual internship — including registration, instant Offer Letter PDF,
          5 milestone tasks, standard project evaluation, public verification ID, and digital
          Certificate PDF — is completely <strong>free (₹0)</strong>. No payment is ever required
          to earn your digital certificate.
        </p>
      </Section>

      <Section title="2. Optional Paid Upgrades">
        <p>Students may voluntarily request optional add-on services inside their workspace:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Fast-Track 24h Code Review (₹99)</strong></li>
          <li><strong>Pro Career Bundle (₹199)</strong></li>
          <li><strong>Printed Certificate + Goodies Pack (₹399)</strong></li>
        </ul>
      </Section>

      <Section title="3. When Refunds Apply">
        <p>
          A full refund for an optional paid upgrade is issued only if the requested service cannot
          be fulfilled due to a technical issue, payment verification error, or service outage on
          CodeMint Technologies&apos; side (including duplicate accidental payments).
        </p>
      </Section>

      <Section title="4. Non-Refundable Situations">
        <ul className="list-disc pl-5 space-y-1">
          <li>Services that have already been delivered (completed review scorecard, issued LoR, or dispatched courier pack)</li>
          <li>Incorrect shipping address provided by the student for physical dispatch</li>
          <li>Rejected task submissions due to plagiarism or missing/inaccessible project links (students may resubmit after fixing)</li>
        </ul>
      </Section>

      <Section title="5. Requesting a Refund">
        <p>
          Email <a href="mailto:support@codemint.in" className="text-emerald-700 font-semibold hover:underline">support@codemint.in</a>{' '}
          with your registered email, Enrollment Reference ID (<code>CM-OL-2026-XXXX</code>), and
          UPI Transaction / Reference ID within 7 days of payment. Verified refunds are processed
          back to the original UPI source within 5–7 business days.
        </p>
      </Section>
    </LegalLayout>
  );
}
