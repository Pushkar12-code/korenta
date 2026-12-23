import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Linkedin,
  Loader2,
  Lock,
  Mail,
  MessageSquare,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import api, { API_BASE_URL, downloadPdf, extractErrorMessage } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import StudentReviewModal from '../components/StudentReviewModal';
import useAutoRefresh from '../hooks/useAutoRefresh';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'submitted', label: 'Pending Review' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'enrolled', label: 'Enrolled' },
];

function fullAssetUrl(path) {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

export default function AdminPage() {
  const [sectionTab, setSectionTab] = useState('enrollments'); // 'enrollments' | 'contacts' | 'upgrades'
  const [metrics, setMetrics] = useState({
    total_students: 0,
    total_enrollments: 0,
    enrolled_only: 0,
    pending_reviews: 0,
    approved_certificates: 0,
    rejected_count: 0,
  });
  const [rows, setRows] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [upgrades, setUpgrades] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [banner, setBanner] = useState(null);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectFeedback, setRejectFeedback] = useState('');
  const [previewProof, setPreviewProof] = useState(null);
  const [activeStudentEmail, setActiveStudentEmail] = useState(null);
  const [activeModalEnrollmentId, setActiveModalEnrollmentId] = useState(null);

  const studentGroups = useMemo(() => {
    const map = new Map();
    for (const row of rows) {
      const key = row.student_email.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          key,
          student_name: row.student_name,
          student_email: row.student_email,
          student_mobile: row.student_mobile,
          college_name: row.college_name,
          enrollments: [],
        });
      }
      map.get(key).enrollments.push(row);
    }
    return Array.from(map.values());
  }, [rows]);

  const activeStudentGroup = useMemo(
    () => studentGroups.find((g) => g.key === activeStudentEmail) || null,
    [studentGroups, activeStudentEmail]
  );

  const unreadContactCount = contacts.filter((c) => c.status === 'new').length;
  const pendingUpgradeCount = upgrades.filter((u) => u.status === 'pending').length;

  const fetchData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
    }
    try {
      const [mRes, rRes, cRes, uRes, refRes] = await Promise.all([
        api.get('/api/admin/metrics'),
        api.get('/api/admin/enrollments', {
          params: {
            status: statusFilter,
            search: search.trim() || undefined,
          },
        }),
        api.get('/api/admin/contacts'),
        api.get('/api/admin/upgrades'),
        api.get('/api/admin/referrals').catch(() => ({ data: [] })),
      ]);
      setMetrics(mRes.data);
      setRows(rRes.data || []);
      setContacts(cRes.data || []);
      setUpgrades(uRes.data || []);
      setReferrals(refRes.data || []);
    } catch (err) {
      if (!silent) {
        setBanner({ type: 'error', text: extractErrorMessage(err) });
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [fetchData, search]);

  const refreshAdminSilently = useCallback(() => {
    fetchData({ silent: true });
  }, [fetchData]);

  useAutoRefresh(refreshAdminSilently, 45000, !loading);

  const handleApproveAll = async (row) => {
    setBanner(null);
    setActionLoadingId(row.id);
    try {
      const { data } = await api.post(`/api/admin/enrollments/${row.id}/approve-all`, {
        feedback: 'All tasks approved! Congratulations on earning your verified Korenta Technologies certificate.',
      });
      setBanner({
        type: 'success',
        text: `Approved all tasks for ${data.student_name} (${data.domain_title}). Certificate ID: ${data.certificate_id} • Payment status: ${data.payment_status}`,
      });
      await fetchData();
    } catch (err) {
      setBanner({ type: 'error', text: extractErrorMessage(err) });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReviewTask = async (enrollmentId, taskLevel, action, feedback) => {
    setBanner(null);
    setActionLoadingId(`task-${enrollmentId}-${taskLevel}`);
    try {
      const { data } = await api.post(
        `/api/admin/enrollments/${enrollmentId}/tasks/${taskLevel}/review`,
        { action, feedback }
      );
      setRows((prev) => prev.map((r) => (r.id === data.id ? data : r)));
      setBanner({
        type: 'success',
        text: `Task ${taskLevel} marked as ${action === 'approve' ? 'Approved' : 'Changes Requested'} for ${data.student_name}.`,
      });
      return true;
    } catch (err) {
      setBanner({ type: 'error', text: extractErrorMessage(err) });
      return false;
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleUpdatePaymentStatus = async (enrollmentId, paymentStatus) => {
    setBanner(null);
    setActionLoadingId(`pay-${enrollmentId}`);
    try {
      const { data } = await api.patch(
        `/api/admin/enrollments/${enrollmentId}/payment-status`,
        { payment_status: paymentStatus }
      );
      setRows((prev) => prev.map((r) => (r.id === data.id ? data : r)));
      setBanner({
        type: 'success',
        text: `Certificate payment_status updated to ${data.payment_status} for ${data.student_name}.`,
      });
    } catch (err) {
      setBanner({ type: 'error', text: extractErrorMessage(err) });
    } finally {
      setActionLoadingId(null);
    }
  };

  const confirmReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBanner(null);
    setActionLoadingId(rejectTarget.id);
    try {
      await api.post(`/api/admin/enrollments/${rejectTarget.id}/review`, {
        action: 'reject',
        feedback: rejectFeedback.trim() || undefined,
      });
      setBanner({
        type: 'success',
        text: `Marked ${rejectTarget.student_name}'s submission as Rejected with feedback.`,
      });
      setRejectTarget(null);
      setRejectFeedback('');
      await fetchData();
    } catch (err) {
      setBanner({ type: 'error', text: extractErrorMessage(err) });
    } finally {
      setActionLoadingId(null);
    }
  };

  const toggleContactStatus = async (contact) => {
    const nextStatus = contact.status === 'new' ? 'reviewed' : 'new';
    try {
      const { data } = await api.patch(`/api/admin/contacts/${contact.id}`, {
        status: nextStatus,
      });
      setContacts((prev) => prev.map((item) => (item.id === data.id ? data : item)));
    } catch (err) {
      setBanner({ type: 'error', text: extractErrorMessage(err) });
    }
  };

  const updateUpgradeStatus = async (reqId, nextStatus) => {
    try {
      const { data } = await api.patch(`/api/admin/upgrades/${reqId}`, {
        status: nextStatus,
      });
      setUpgrades((prev) => prev.map((item) => (item.id === data.id ? data : item)));
      setBanner({
        type: 'success',
        text: `Updated ${data.student_name}'s ${data.plan_name} request to "${data.status}".`,
      });
    } catch (err) {
      setBanner({ type: 'error', text: extractErrorMessage(err) });
    }
  };

  const handleDownloadPdf = async (url, filename) => {
    try {
      await downloadPdf(url, filename);
    } catch (err) {
      setBanner({ type: 'error', text: extractErrorMessage(err, 'PDF download failed.') });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-2">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Founder &amp; CHRO Console
          </span>
          <h1 className="text-3xl font-display font-extrabold text-[#0B1120]">
            Admin Review Panel
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Verify LinkedIn screenshots, review 5-task proof links, issue Certificate IDs, and
            respond to Contact Queries.
          </p>
        </div>

        <button
          onClick={fetchData}
          className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-200 hover:border-[#0B1120] px-4 py-2.5 text-sm font-semibold text-[#0B1120] shadow-sm transition self-start"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Feedback Banner */}
      {banner && (
        <div
          className={`flex items-start justify-between gap-3 rounded-2xl border px-5 py-4 text-sm font-medium ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {banner.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            onClick={() => setBanner(null)}
            className="text-xs font-bold opacity-70 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-slate-100 text-[#0B1120] flex items-center justify-center shrink-0">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-3xl font-display font-extrabold text-[#0B1120] tabular-nums">
              {metrics.total_students}
            </p>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Students
            </p>
          </div>
        </div>

        <div className="bg-white border border-amber-200 rounded-2xl p-6 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <p className="text-3xl font-display font-extrabold text-[#0B1120] tabular-nums">
              {metrics.pending_reviews}
            </p>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              Pending Reviews
            </p>
          </div>
        </div>

        <div className="bg-white border border-emerald-200 rounded-2xl p-6 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <p className="text-3xl font-display font-extrabold text-[#0B1120] tabular-nums">
              {metrics.approved_certificates}
            </p>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Approved Certificates
            </p>
          </div>
        </div>

        <div className="bg-white border border-cyan-200 rounded-2xl p-6 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-cyan-50 text-cyan-700 flex items-center justify-center shrink-0">
            <MessageSquare className="h-6 w-6" />
          </div>
          <div>
            <p className="text-3xl font-display font-extrabold text-[#0B1120] tabular-nums">
              {contacts.length}
            </p>
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">
              Contact Queries
            </p>
          </div>
        </div>
      </div>

      {/* Section Switcher: Enrollments vs Contact Queries vs Upgrades vs Referrals */}
      <div className="inline-flex flex-wrap rounded-xl bg-white border border-slate-200 p-1 shadow-sm">
        <button
          type="button"
          onClick={() => setSectionTab('enrollments')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
            sectionTab === 'enrollments'
              ? 'bg-[#0B1120] text-white'
              : 'text-slate-600 hover:text-[#0B1120]'
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          Enrollments &amp; Reviews
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('contacts')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
            sectionTab === 'contacts'
              ? 'bg-[#0B1120] text-white'
              : 'text-slate-600 hover:text-[#0B1120]'
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          Contact Queries
          {unreadContactCount > 0 && (
            <span className="rounded-full bg-emerald-500 text-[#0B1120] text-[11px] font-extrabold px-2 py-0.5">
              {unreadContactCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('upgrades')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
            sectionTab === 'upgrades'
              ? 'bg-[#0B1120] text-white'
              : 'text-slate-600 hover:text-[#0B1120]'
          }`}
        >
          <Package className="h-4 w-4" />
          Upgrade Requests
          {pendingUpgradeCount > 0 && (
            <span className="rounded-full bg-amber-400 text-[#0B1120] text-[11px] font-extrabold px-2 py-0.5">
              {pendingUpgradeCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('referrals')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
            sectionTab === 'referrals'
              ? 'bg-[#0B1120] text-white'
              : 'text-slate-600 hover:text-[#0B1120]'
          }`}
        >
          <Users className="h-4 w-4" />
          Referrals
          {referrals.length > 0 && (
            <span className="rounded-full bg-emerald-500 text-[#0B1120] text-[11px] font-extrabold px-2 py-0.5">
              {referrals.length}
            </span>
          )}
        </button>
      </div>

      {sectionTab === 'enrollments' ? (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-card overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setStatusFilter(tab.key)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    statusFilter === tab.key
                      ? 'bg-[#0B1120] text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-[#0B1120]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student, college, ID..."
                className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Student</th>
                  <th className="py-3.5 px-4">Domain(s) &amp; Track Progress</th>
                  <th className="py-3.5 px-4">LinkedIn Gate</th>
                  <th className="py-3.5 px-4">Status / Cert &amp; Payment</th>
                  <th className="py-3.5 px-5 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500">
                      <Loader2 className="h-5 w-5 animate-spin inline mr-2 text-emerald-600" />
                      Loading students...
                    </td>
                  </tr>
                ) : studentGroups.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500">
                      No students found matching your current filter.
                    </td>
                  </tr>
                ) : (
                  studentGroups.map((group) => {
                    const primary = group.enrollments[0];
                    const screenshotUrl = fullAssetUrl(primary.linkedin_screenshot_path);
                    return (
                      <tr
                        key={group.key}
                        onClick={() => {
                          setActiveStudentEmail(group.key);
                          setActiveModalEnrollmentId(primary.id);
                        }}
                        className="hover:bg-emerald-50/40 cursor-pointer transition align-top"
                      >
                        <td className="py-4 px-5">
                          <p className="font-bold text-[#0B1120]">{group.student_name}</p>
                          <p className="text-xs text-slate-500">{group.student_email}</p>
                          <p className="text-xs text-slate-600 mt-0.5 max-w-[220px] truncate">
                            {group.college_name}
                          </p>
                          {group.student_mobile && (
                            <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                              {group.student_mobile}
                            </p>
                          )}
                        </td>

                        <td className="py-4 px-4 space-y-2">
                          {group.enrollments.map((enr) => {
                            const reqTasks =
                              enr.required_tasks_count || (enr.duration_days === 90 ? 6 : 5);
                            const verified = enr.verified_tasks_count || 0;
                            const submitted = enr.submitted_tasks_count || 0;
                            const changesReq = enr.changes_requested_count || 0;
                            return (
                              <div key={enr.id} className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-[#0B1120]">
                                    {enr.domain_title}
                                  </span>
                                  <span className="rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                                    {enr.duration_days === 90 ? '3 Months · 6 Tasks' : '1 Month · 5 Tasks'}
                                  </span>
                                  <span className="text-[11px] font-mono text-slate-400">
                                    {enr.enrollment_id}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-bold text-emerald-700">
                                    {verified}/{reqTasks} Verified
                                  </span>
                                  {submitted > 0 && (
                                    <span className="text-slate-500">
                                      {submitted} submitted
                                    </span>
                                  )}
                                  {changesReq > 0 && (
                                    <span className="rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 font-bold text-rose-700">
                                      {changesReq} changes req.
                                    </span>
                                  )}
                                  {!submitted && enr.latest_submission && (
                                    <span className="rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 font-semibold text-slate-600">
                                      Legacy link
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </td>

                        <td className="py-4 px-4">
                          {primary.linkedin_shared ? (
                            <div className="space-y-1.5">
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 capitalize">
                                <CheckCircle2 className="h-3 w-3" />
                                {primary.linkedin_status}
                              </span>
                              <div
                                className="flex flex-wrap gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {screenshotUrl && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewProof({
                                        studentName: group.student_name,
                                        url: screenshotUrl,
                                        postUrl: primary.linkedin_post_url,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-300 hover:border-[#0B1120] px-2 py-1 text-[11px] font-semibold text-[#0B1120] transition"
                                  >
                                    <ImageIcon className="h-3 w-3 text-[#0A66C2]" />
                                    Shot
                                  </button>
                                )}
                                {primary.linkedin_post_url && (
                                  <a
                                    href={primary.linkedin_post_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg bg-cyan-50 border border-cyan-200 px-2 py-1 text-[11px] font-semibold text-[#0A66C2]"
                                  >
                                    <Linkedin className="h-3 w-3" />
                                    Post
                                  </a>
                                )}
                              </div>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                              Pending
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-4">
                          <div className="space-y-1.5">
                            <StatusBadge status={primary.status} compact />
                            <div className="flex flex-wrap items-center gap-1.5">
                              {primary.certificate_id && (
                                <Link
                                  to={`/verify?id=${encodeURIComponent(primary.certificate_id)}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-700 hover:underline"
                                >
                                  {primary.certificate_id}
                                  <ExternalLink className="h-3 w-3" />
                                </Link>
                              )}
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  primary.payment_status === 'PAID' ||
                                  primary.payment_status === 'FREE'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                {primary.payment_status === 'PENDING' && (
                                  <Lock className="h-2.5 w-2.5" />
                                )}
                                {primary.payment_status}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveStudentEmail(group.key);
                              setActiveModalEnrollmentId(primary.id);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1120] hover:bg-emerald-600 text-white px-4 py-2 text-xs font-bold transition shadow-sm"
                          >
                            Review {primary.required_tasks_count || (primary.duration_days === 90 ? 6 : 5)} Tasks
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : sectionTab === 'contacts' ? (
        /* Contact Queries Tab */
        <div className="bg-white border border-slate-200 rounded-2xl shadow-card overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-lg text-[#0B1120]">Contact Queries</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Messages submitted via the public /contact page.
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
              {unreadContactCount} New
            </span>
          </div>

          {contacts.length === 0 ? (
            <div className="py-14 text-center text-slate-500 text-sm">
              <MessageSquare className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              No contact messages yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {contacts.map((item) => (
                <div
                  key={item.id}
                  className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-slate-50/70 transition"
                >
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                          item.status === 'new'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {item.status}
                      </span>
                      <span className="rounded-full bg-cyan-50 border border-cyan-200 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-800">
                        {item.subject}
                      </span>
                      <span className="text-xs text-slate-400">
                        {new Date(item.created_at).toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <span className="font-bold text-[#0B1120]">{item.name}</span>
                      <a
                        href={`mailto:${item.email}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        {item.email}
                      </a>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {item.message}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`mailto:${item.email}?subject=Re: ${encodeURIComponent(item.subject)}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 hover:border-[#0B1120] px-3 py-1.5 text-xs font-semibold text-[#0B1120] transition"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Reply
                    </a>
                    <button
                      type="button"
                      onClick={() => toggleContactStatus(item)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        item.status === 'new'
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {item.status === 'new' ? 'Mark Reviewed' : 'Reopen'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Optional Paid Upgrade Requests Tab */
        <div className="bg-white border border-slate-200 rounded-2xl shadow-card overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-lg text-[#0B1120]">
                Optional Upgrade Requests
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Verify manual UPI transaction references and mark orders Paid or Fulfilled.
              </p>
            </div>
            <span className="rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-800">
              {pendingUpgradeCount} Pending
            </span>
          </div>

          {upgrades.length === 0 ? (
            <div className="py-14 text-center text-slate-500 text-sm">
              <Package className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              No upgrade requests submitted yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {upgrades.map((u) => (
                <div
                  key={u.id}
                  className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-slate-50/70 transition"
                >
                  <div className="space-y-1.5 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          u.status === 'fulfilled'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : u.status === 'paid'
                              ? 'bg-cyan-50 text-cyan-700 border-cyan-200'
                              : u.status === 'rejected'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {u.status}
                      </span>
                      <span className="font-bold text-[#0B1120]">{u.plan_name}</span>
                      <span className="font-mono font-extrabold text-emerald-700">
                        ₹{u.amount_inr}
                      </span>
                      {u.enrollment_ref && (
                        <span className="font-mono text-xs text-slate-500">{u.enrollment_ref}</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-700">
                      <strong>{u.student_name}</strong> ({u.student_email}) • UPI Ref:{' '}
                      <span className="font-mono font-bold text-[#0B1120] bg-slate-100 px-2 py-0.5 rounded">
                        {u.upi_reference}
                      </span>
                    </p>
                    {u.shipping_address && (
                      <p className="text-xs text-slate-600">
                        <strong>Ship To:</strong> {u.shipping_address}
                      </p>
                    )}
                    {u.notes && (
                      <p className="text-xs text-slate-500">
                        <strong>Notes:</strong> {u.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {u.status !== 'paid' && u.status !== 'fulfilled' && (
                      <button
                        type="button"
                        onClick={() => updateUpgradeStatus(u.id, 'paid')}
                        className="rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white px-3 py-1.5 text-xs font-bold transition"
                      >
                        Mark Paid
                      </button>
                    )}
                    {u.status !== 'fulfilled' && (
                      <button
                        type="button"
                        onClick={() => updateUpgradeStatus(u.id, 'fulfilled')}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-bold transition"
                      >
                        Mark Fulfilled
                      </button>
                    )}
                    {u.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => updateUpgradeStatus(u.id, 'rejected')}
                        className="rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 px-3 py-1.5 text-xs font-bold transition"
                      >
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {sectionTab === 'referrals' && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-card overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-display font-bold text-[#0B1120]">
                Campus Ambassador Referrals
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Only referrals who completed LinkedIn verification (or were approved) count toward
                the 20-referral Campus Lead milestone.
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
              {referrals.length} Active Referrer{referrals.length === 1 ? '' : 's'}
            </span>
          </div>

          {referrals.length === 0 ? (
            <div className="py-14 text-center text-slate-500 text-sm">
              <Users className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              No referred signups recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">Referrer</th>
                    <th className="py-3.5 px-4">Referral Code</th>
                    <th className="py-3.5 px-4">Verified Count</th>
                    <th className="py-3.5 px-4">Total Signups</th>
                    <th className="py-3.5 px-5 text-right">Milestone Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {referrals.map((ref) => (
                    <tr key={ref.user_id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-5">
                        <p className="font-bold text-[#0B1120]">{ref.name}</p>
                        <p className="text-xs text-slate-500">
                          {ref.email} · {ref.college_name}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#0B1120]">
                        {ref.referral_code}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-sm font-extrabold text-emerald-700">
                        {ref.verified_count} / {ref.target_count}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-sm text-slate-600">
                        {ref.total_count}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {ref.milestone_reached ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Campus Lead Unlocked
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                            {Math.max(0, ref.target_count - ref.verified_count)} remaining
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Grouped Student 5-Task Review Modal */}
      {activeStudentGroup && (
        <StudentReviewModal
          studentGroup={activeStudentGroup}
          initialEnrollmentId={activeModalEnrollmentId}
          fullAssetUrl={fullAssetUrl}
          onClose={() => {
            setActiveStudentEmail(null);
            setActiveModalEnrollmentId(null);
          }}
          onApproveAll={handleApproveAll}
          onReviewTask={handleReviewTask}
          onUpdatePaymentStatus={handleUpdatePaymentStatus}
          onPreviewScreenshot={(proof) => setPreviewProof(proof)}
          onDownloadPdf={handleDownloadPdf}
          onRejectEnrollment={(row) => {
            setRejectTarget(row);
            setRejectFeedback(row.admin_feedback || '');
          }}
          busyId={actionLoadingId}
        />
      )}

      {/* LinkedIn Screenshot Lightbox Modal */}
      {previewProof && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/70 backdrop-blur-sm p-4"
          onClick={() => setPreviewProof(null)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h3 className="font-display font-bold text-[#0B1120]">
                  LinkedIn Proof — {previewProof.studentName}
                </h3>
                {previewProof.postUrl && (
                  <a
                    href={previewProof.postUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#0A66C2] hover:underline inline-flex items-center gap-1 mt-0.5"
                  >
                    Open LinkedIn Post
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <button
                onClick={() => setPreviewProof(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0B1120]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 bg-slate-50 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={previewProof.url}
                alt={`LinkedIn proof by ${previewProof.studentName}`}
                className="max-h-[65vh] w-auto rounded-xl border border-slate-200 shadow-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* Reject Feedback Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/60 backdrop-blur-sm px-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-display font-bold text-[#0B1120]">Reject Submission</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {rejectTarget.student_name} • {rejectTarget.domain_title}
                </p>
              </div>
              <button
                onClick={() => setRejectTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0B1120]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={confirmReject} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#0B1120] mb-1.5">
                  Feedback for Student (Optional)
                </label>
                <textarea
                  rows={4}
                  value={rejectFeedback}
                  onChange={(e) => setRejectFeedback(e.target.value)}
                  placeholder="e.g., Live demo URL returned 404. Please redeploy and include screenshots in README."
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-200 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoadingId === rejectTarget.id}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 px-4 py-2 text-sm font-bold text-white"
                >
                  {actionLoadingId === rejectTarget.id && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Confirm Reject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
