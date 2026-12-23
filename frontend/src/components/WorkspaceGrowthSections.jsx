import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Loader2,
  Package,
  QrCode,
  Sparkles,
  Users,
  X,
  Zap,
  FileBadge2,
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import { getFrontendOrigin } from '../utils/links';

const PLAN_ICONS = {
  fast_track_review: Zap,
  pro_career_bundle: FileBadge2,
  printed_goodies_pack: Package,
};

const STATUS_BADGES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  paid: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  fulfilled: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function WorkspaceGrowthSections({ activeEnrollmentId }) {
  const [referrals, setReferrals] = useState(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const [plans, setPlans] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [upiId, setUpiId] = useState('korenta@upi');

  const [selectedPlan, setSelectedPlan] = useState(null);
  const [upiReference, setUpiReference] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [toast, setToast] = useState('');

  const loadData = () => {
    Promise.all([
      api.get('/api/referrals/me').catch(() => ({ data: null })),
      api.get('/api/upgrades/plans').catch(() => ({ data: [] })),
      api.get('/api/upgrades/me').catch(() => ({ data: [] })),
      api.get('/api/public-config').catch(() => ({ data: null })),
    ]).then(([refRes, planRes, reqRes, cfgRes]) => {
      if (refRes?.data) setReferrals(refRes.data);
      if (Array.isArray(planRes?.data)) setPlans(planRes.data);
      if (Array.isArray(reqRes?.data)) setMyRequests(reqRes.data);
      if (cfgRes?.data?.upi_id) setUpiId(cfgRes.data.upi_id);
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  const referralLink = referrals?.referral_code
    ? `${getFrontendOrigin()}/apply?ref=${referrals.referral_code}`
    : referrals?.referral_link || '';

  const copyReferral = async () => {
    if (!referralLink) return;
    try {
      await navigator.clipboard.writeText(referralLink);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = referralLink;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2200);
  };

  const openModal = (plan) => {
    setSelectedPlan(plan);
    setUpiReference('');
    setShippingAddress('');
    setNotes('');
    setModalError('');
  };

  const handleUpgradeSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPlan) return;
    setModalError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/api/upgrades/request', {
        plan_key: selectedPlan.plan_key,
        enrollment_id: activeEnrollmentId || null,
        upi_reference: upiReference.trim(),
        shipping_address: selectedPlan.requires_address ? shippingAddress.trim() : null,
        notes: notes.trim() || null,
      });
      setMyRequests((prev) => [data, ...prev]);
      setSelectedPlan(null);
      setToast(`Upgrade request submitted for ${data.plan_name}! Ref: ${data.upi_reference}`);
      setTimeout(() => setToast(''), 5000);
    } catch (err) {
      setModalError(extractErrorMessage(err, 'Could not submit upgrade request.'));
    } finally {
      setSubmitting(false);
    }
  };

  const refCount = referrals?.referral_count || 0;
  const totalRefCount = referrals?.total_referral_count ?? refCount;
  const targetCount = referrals?.target_count || 20;
  const remaining = Math.max(0, targetCount - refCount);
  const progressPct = Math.min(100, Math.round((refCount / targetCount) * 100));

  return (
    <div className="space-y-8 pt-4">
      {toast && (
        <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-3.5 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          {toast}
        </div>
      )}

      {/* ================= CAMPUS AMBASSADOR / REFER & EARN ================= */}
      {referrals && (
        <section className="rounded-3xl bg-[#0B1120] border border-slate-800 p-6 sm:p-8 text-white relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.25)_0%,transparent_70%)] blur-2xl"
          />
          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-300">
                <Coins className="h-3.5 w-3.5" />
                Campus Ambassador Program
              </div>
              <h3 className="text-2xl font-display font-extrabold">
                Refer &amp; Unlock Campus Lead Perks
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Share your referral link with classmates. Hit{' '}
                <strong className="text-white">20 verified referrals</strong> to unlock a{' '}
                <strong className="text-emerald-400">
                  Verified Campus Lead Certificate + Letter of Recommendation (LoR) + Exclusive
                  Goodies Kit &amp; Priority Evaluation
                </strong>
                .
              </p>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  readOnly
                  value={referralLink}
                  className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-4 py-2.5 text-xs font-mono text-emerald-300 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={copyReferral}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0B1120] px-5 py-2.5 text-xs font-extrabold transition shrink-0"
                >
                  {copiedRef ? (
                    <>
                      <Check className="h-4 w-4" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy Link ({referrals.referral_code})
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-white/[0.05] border border-slate-700/80 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                  <Users className="h-4 w-4 text-emerald-400" />
                  Your Referrals
                </span>
                <span className="font-mono text-lg font-extrabold text-emerald-400">
                  {refCount} / {targetCount}
                </span>
              </div>

              <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                {referrals.milestone_reached
                  ? 'Milestone unlocked! Reach out on /contact to claim your Verified Campus Lead Certificate + Letter of Recommendation (LoR) + Exclusive Goodies Kit & Priority Evaluation.'
                  : `${remaining} more verified signups (with LinkedIn verification) to unlock Verified Campus Lead Certificate + Letter of Recommendation (LoR) + Exclusive Goodies Kit & Priority Evaluation.`}
              </p>
              {totalRefCount > refCount && (
                <p className="text-[11px] text-slate-500">
                  {totalRefCount} total signup{totalRefCount === 1 ? '' : 's'} ({refCount} verified,{' '}
                  {totalRefCount - refCount} pending LinkedIn verification).
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Optional paid upgrade cards hidden from public UI until pricing is enabled */}
      {false && plans.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-emerald-700">
                <Sparkles className="h-3.5 w-3.5" />
                100% Optional
              </span>
              <h3 className="text-2xl font-display font-extrabold text-[#0B1120] mt-0.5">
                Optional Upgrades
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">
                Upgrade only if you want optional add-ons alongside your core internship track.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {plans.map((plan) => {
              const Icon = PLAN_ICONS[plan.plan_key] || Sparkles;
              const existingReq = myRequests.find((r) => r.plan_key === plan.plan_key);
              return (
                <div
                  key={plan.plan_key}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 p-6 shadow-sm hover:shadow-card transition flex flex-col"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-display text-2xl font-extrabold text-[#0B1120]">
                      ₹{plan.amount_inr}
                    </span>
                  </div>

                  <h4 className="mt-4 font-display font-bold text-base text-[#0B1120]">
                    {plan.plan_name}
                  </h4>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{plan.tagline}</p>

                  <ul className="mt-4 space-y-2 text-xs text-slate-700">
                    {plan.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-auto pt-5 space-y-2">
                    {existingReq && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Latest request:</span>
                        <span
                          className={`rounded-full border px-2 py-0.5 font-bold uppercase ${
                            STATUS_BADGES[existingReq.status] || STATUS_BADGES.pending
                          }`}
                        >
                          {existingReq.status}
                        </span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => openModal(plan)}
                      className="w-full rounded-xl bg-[#0B1120] hover:bg-[#059669] px-4 py-2.5 text-xs font-bold text-white transition"
                    >
                      Request Upgrade (₹{plan.amount_inr})
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ================= UPGRADE REQUEST MODAL (Manual UPI Verification) ================= */}
      {selectedPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/70 backdrop-blur-sm p-4"
          onClick={() => setSelectedPlan(null)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between px-6 py-4 bg-[#0B1120] text-white">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                  Optional Upgrade · Manual UPI Verification
                </p>
                <h3 className="font-display font-bold text-lg mt-0.5">
                  {selectedPlan.plan_name} — ₹{selectedPlan.amount_inr}
                </h3>
              </div>
              <button
                onClick={() => setSelectedPlan(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpgradeSubmit} className="p-6 space-y-4 overflow-y-auto">
              {/* UPI QR Placeholder */}
              <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl bg-slate-50 border border-slate-200 p-4">
                <div className="h-24 w-24 rounded-xl bg-white border-2 border-dashed border-emerald-400 flex flex-col items-center justify-center text-emerald-700 shrink-0">
                  <QrCode className="h-11 w-11" />
                  <span className="text-[9px] font-bold uppercase mt-0.5">UPI QR</span>
                </div>
                <div className="space-y-1 text-center sm:text-left">
                  <p className="text-xs font-bold text-[#0B1120]">
                    1. Scan QR or pay to UPI ID:
                  </p>
                  <p className="font-mono text-sm font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 inline-block px-2.5 py-0.5 rounded-lg">
                    {upiId}
                  </p>
                  <p className="text-xs text-slate-600">
                    Amount: <strong>₹{selectedPlan.amount_inr}</strong> • Paste your 12-digit UTR /
                    UPI Reference ID below so our team can verify and activate it.
                  </p>
                </div>
              </div>

              {modalError && (
                <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  {modalError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#0B1120] mb-1">
                  UPI Transaction / Reference ID <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  minLength={4}
                  value={upiReference}
                  onChange={(e) => setUpiReference(e.target.value)}
                  placeholder="e.g., 432198765432 or T240812..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              {selectedPlan.requires_address && (
                <div>
                  <label className="block text-xs font-bold text-[#0B1120] mb-1">
                    Full Shipping Address (with PIN code){' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="House/Hostel, Street, City, State - PIN Code, Phone"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 resize-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#0B1120] mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any special request (e.g., T-shirt size / focus areas)"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedPlan(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-60 px-5 py-2.5 text-xs font-bold text-white"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
