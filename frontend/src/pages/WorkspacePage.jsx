import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileDown,
  FileSpreadsheet,
  Github,
  Image as ImageIcon,
  Linkedin,
  Loader2,
  Lock,
  Plus,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Unlock,
  Upload,
} from 'lucide-react';
import api, { API_BASE_URL, downloadPdf, extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import DomainIcon from '../components/DomainIcon';
import TaskSubmissionCard from '../components/TaskSubmissionCard';
import WorkspaceGrowthSections from '../components/WorkspaceGrowthSections';
import WhatsAppButton from '../components/WhatsAppButton';
import { buildLinkedInAddCertUrl, getFrontendOrigin } from '../utils/links';
import useAutoRefresh from '../hooks/useAutoRefresh';

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + (dateStr.includes('T') ? '' : 'T00:00:00'));
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDuration(days) {
  if (days === 90) return '3 Months (90 Days)';
  if (days === 30) return '1 Month (30 Days)';
  return `${days} Days`;
}

function buildLinkedInCaption(enrollment) {
  const totalTasks = enrollment.required_tasks_count || (enrollment.duration_days === 90 ? 6 : 5);
  const trackText =
    totalTasks === 6
      ? '5 core milestone tasks + 1 full Capstone / Major Project'
      : '5 hands-on core milestone tasks';
  return `Excited to share that I have been selected as a ${enrollment.domain.title} Intern at Korenta Technologies! 🚀

Over the next ${enrollment.duration_days} days, I'll be building ${trackText} — documenting real, verifiable proof of work.

Grateful for this opportunity to learn, build, and grow. Let's ship! 💻✨

#Korenta #KorentaTechnologies #VirtualInternship #${enrollment.domain.title.replace(/[^a-zA-Z0-9]/g, '')} #BuildInPublic #TechLearning`;
}

function fullAssetUrl(path) {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

function isValidLinkedInPostUrl(raw) {
  const trimmed = (raw || '').trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) {
      return path.startsWith('/posts/') || path.startsWith('/feed/update/');
    }
    if (host === 'lnkd.in' || host.endsWith('.lnkd.in')) {
      return path.replace(/^\/+|\/+$/g, '').length > 0;
    }
    return false;
  } catch {
    return false;
  }
}

export default function WorkspacePage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [domains, setDomains] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState(null);
  const [showApplyPanel, setShowApplyPanel] = useState(false);

  const [applyDomainId, setApplyDomainId] = useState('');
  const [applyDuration, setApplyDuration] = useState(30);

  // LinkedIn Gate Upload State
  const [linkedinFile, setLinkedinFile] = useState(null);
  const [linkedinPreview, setLinkedinPreview] = useState(null);
  const [linkedinPostUrl, setLinkedinPostUrl] = useState('');
  const [uploadingLinkedIn, setUploadingLinkedIn] = useState(false);
  const [showReplaceLinkedIn, setShowReplaceLinkedIn] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedPortfolio, setCopiedPortfolio] = useState(false);

  const [submissionForm, setSubmissionForm] = useState({
    github_url: '',
    demo_url: '',
    notes: '',
  });

  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [submittingProof, setSubmittingProof] = useState(false);
  const [submittingTaskLevel, setSubmittingTaskLevel] = useState(null);
  const [downloadingKey, setDownloadingKey] = useState(null);
  const [banner, setBanner] = useState(null);

  const activeEnrollment = useMemo(
    () => enrollments.find((e) => e.id === selectedEnrollmentId) || enrollments[0] || null,
    [enrollments, selectedEnrollmentId]
  );

  const tasksUnlocked = Boolean(activeEnrollment?.linkedin_shared);
  const requiredTasks =
    activeEnrollment?.required_tasks_count ||
    (activeEnrollment?.duration_days === 90 ? 6 : 5);

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const [domRes, enrRes] = await Promise.all([
        api.get('/api/domains'),
        api.get('/api/enrollments/me'),
      ]);
      const domList = domRes.data || [];
      const enrList = enrRes.data || [];
      setDomains(domList);
      setEnrollments(enrList);

      const paramSlug = searchParams.get('domain');
      const paramDuration = Number(searchParams.get('duration'));
      if (paramDuration === 30 || paramDuration === 90) {
        setApplyDuration(paramDuration);
      }

      if (paramSlug) {
        const matchedDomain = domList.find((d) => d.slug === paramSlug);
        const alreadyEnrolled = enrList.find((e) => e.domain.slug === paramSlug);
        if (alreadyEnrolled) {
          setSelectedEnrollmentId(alreadyEnrolled.id);
          setShowApplyPanel(false);
        } else if (matchedDomain) {
          setApplyDomainId(String(matchedDomain.id));
          setShowApplyPanel(true);
        }
      } else if (enrList.length > 0) {
        setSelectedEnrollmentId(enrList[0].id);
        setShowApplyPanel(false);
      } else {
        setShowApplyPanel(true);
        if (domList.length > 0) {
          setApplyDomainId(String(domList[0].id));
        }
      }
    } catch (err) {
      setBanner({ type: 'error', text: extractErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Silent background refresh for status updates (e.g., certificate approval)
  const refreshEnrollmentsSilently = useCallback(async () => {
    try {
      const { data } = await api.get('/api/enrollments/me');
      if (Array.isArray(data)) {
        setEnrollments(data);
      }
    } catch {
      // Silent background refresh — ignore transient network blips
    }
  }, []);

  useAutoRefresh(refreshEnrollmentsSilently, 45000, !loading);

  // Reset form state when switching enrollments
  useEffect(() => {
    if (activeEnrollment?.latest_submission) {
      setSubmissionForm({
        github_url: activeEnrollment.latest_submission.github_url || '',
        demo_url: activeEnrollment.latest_submission.demo_url || '',
        notes: activeEnrollment.latest_submission.notes || '',
      });
    } else {
      setSubmissionForm({ github_url: '', demo_url: '', notes: '' });
    }
    setLinkedinPostUrl(activeEnrollment?.linkedin_post_url || '');
    setLinkedinFile(null);
    setLinkedinPreview(null);
    setShowReplaceLinkedIn(false);
  }, [activeEnrollment?.id, activeEnrollment?.latest_submission?.id]);

  // Clean up object URL preview
  useEffect(() => {
    if (!linkedinFile) {
      setLinkedinPreview(null);
      return;
    }
    const url = URL.createObjectURL(linkedinFile);
    setLinkedinPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [linkedinFile]);

  const enrolledDomainIds = useMemo(
    () => new Set(enrollments.map((e) => e.domain.id)),
    [enrollments]
  );

  const availableDomains = useMemo(
    () => domains.filter((d) => !enrolledDomainIds.has(d.id)),
    [domains, enrolledDomainIds]
  );

  useEffect(() => {
    if (
      availableDomains.length > 0 &&
      !availableDomains.some((d) => String(d.id) === applyDomainId)
    ) {
      setApplyDomainId(String(availableDomains[0].id));
    }
  }, [availableDomains, applyDomainId]);

  const handleApply = async (e) => {
    e.preventDefault();
    if (!applyDomainId) return;
    setBanner(null);
    setApplying(true);
    try {
      const { data } = await api.post('/api/enrollments', {
        domain_id: Number(applyDomainId),
        duration_days: Number(applyDuration),
      });
      setEnrollments((prev) => [data, ...prev]);
      setSelectedEnrollmentId(data.id);
      setShowApplyPanel(false);
      setSearchParams({});
      setBanner({
        type: 'success',
        text: `Enrolled in ${data.domain.title} (${data.enrollment_id})! Download your Offer Letter, share it on LinkedIn, and upload the screenshot to unlock all 5 tasks.`,
      });
    } catch (err) {
      setBanner({ type: 'error', text: extractErrorMessage(err) });
    } finally {
      setApplying(false);
    }
  };

  const handleCopyCaption = async () => {
    if (!activeEnrollment) return;
    const caption = buildLinkedInCaption(activeEnrollment);
    try {
      await navigator.clipboard.writeText(caption);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2500);
    } catch {
      // Fallback for non-secure contexts
      const textarea = document.createElement('textarea');
      textarea.value = caption;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2500);
    }
  };

  const handleLinkedInUpload = async (e) => {
    e.preventDefault();
    const trimmedPostUrl = linkedinPostUrl.trim();
    if (!activeEnrollment || !linkedinFile) {
      setBanner({
        type: 'error',
        text: 'Please choose a PNG, JPG, or WEBP screenshot of your LinkedIn post.',
      });
      return;
    }
    if (!trimmedPostUrl) {
      setBanner({
        type: 'error',
        text: 'LinkedIn Post URL is required to unlock your tasks.',
      });
      return;
    }
    if (!isValidLinkedInPostUrl(trimmedPostUrl)) {
      setBanner({
        type: 'error',
        text: 'Please enter a valid LinkedIn post URL containing linkedin.com/posts/, linkedin.com/feed/update/, or lnkd.in/.',
      });
      return;
    }
    setBanner(null);
    setUploadingLinkedIn(true);
    try {
      const formData = new FormData();
      formData.append('screenshot', linkedinFile);
      formData.append('post_url', trimmedPostUrl);
      const { data } = await api.post(
        `/api/enrollments/${activeEnrollment.id}/linkedin-proof`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      setEnrollments((prev) => prev.map((item) => (item.id === data.id ? data : item)));
      setLinkedinFile(null);
      setShowReplaceLinkedIn(false);
      setBanner({
        type: 'success',
        text: `LinkedIn post verified and screenshot uploaded! All ${requiredTasks} milestone tasks are now unlocked. Happy building!`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, 'Failed to upload LinkedIn proof.'),
      });
    } finally {
      setUploadingLinkedIn(false);
    }
  };

  const handleDownloadOffer = async (enrollment) => {
    setBanner(null);
    setDownloadingKey(`offer-${enrollment.id}`);
    try {
      await downloadPdf(
        `/api/enrollments/${enrollment.id}/offer-letter`,
        `Korenta_Offer_Letter_${enrollment.enrollment_id}.pdf`
      );
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, 'Failed to download Offer Letter PDF.'),
      });
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleDownloadCertificate = async (enrollment) => {
    setBanner(null);
    setDownloadingKey(`cert-${enrollment.id}`);
    try {
      await downloadPdf(
        `/api/enrollments/${enrollment.id}/certificate`,
        `Korenta_Certificate_${enrollment.certificate_id}.pdf`
      );
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, 'Failed to download Certificate PDF.'),
      });
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleDownloadReportTemplate = async (enrollment) => {
    setBanner(null);
    setDownloadingKey(`report-${enrollment.id}`);
    try {
      const response = await api.get(`/api/enrollments/${enrollment.id}/report-template`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/msword' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Korenta_Internship_Report_Template_${enrollment.enrollment_id}.doc`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setBanner({
        type: 'error',
        text: extractErrorMessage(err, 'Failed to download report template.'),
      });
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleCopyPortfolioLink = async () => {
    if (!user?.username) return;
    const url = `${getFrontendOrigin()}/u/${user.username}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedPortfolio(true);
    setTimeout(() => setCopiedPortfolio(false), 2200);
  };

  const handleSubmitProof = async (e) => {
    e.preventDefault();
    if (!activeEnrollment) return;
    setBanner(null);
    setSubmittingProof(true);
    try {
      const { data } = await api.post(
        `/api/enrollments/${activeEnrollment.id}/submit`,
        submissionForm
      );
      setEnrollments((prev) => prev.map((item) => (item.id === data.id ? data : item)));
      setBanner({
        type: 'success',
        text: 'Task proof submitted! Status updated to "Submitted / Under Review".',
      });
    } catch (err) {
      setBanner({ type: 'error', text: extractErrorMessage(err) });
    } finally {
      setSubmittingProof(false);
    }
  };

  const handleSubmitSingleTask = async (taskLevel, payload) => {
    if (!activeEnrollment) return false;
    setBanner(null);
    setSubmittingTaskLevel(taskLevel);
    try {
      const { data } = await api.post(
        `/api/enrollments/${activeEnrollment.id}/tasks/${taskLevel}/submit`,
        payload
      );
      setEnrollments((prev) => prev.map((item) => (item.id === data.id ? data : item)));
      const updated = (data.task_submissions || []).find((t) => t.task_level === taskLevel);
      if (updated?.status === 'AUTO_APPROVED') {
        setBanner({
          type: 'success',
          text: `Task ${taskLevel} Auto-Approved! ${updated.verification_reason || ''}`,
        });
      } else if (updated?.status === 'CHANGES_REQUESTED') {
        setBanner({
          type: 'error',
          text: `Task ${taskLevel} — Changes Requested: ${updated.verification_reason || 'Please check your link and resubmit.'}`,
        });
      } else {
        setBanner({
          type: 'success',
          text: `Task ${taskLevel} submitted! ${updated?.verification_reason || 'Queued for review.'}`,
        });
      }
      return true;
    } catch (err) {
      setBanner({ type: 'error', text: extractErrorMessage(err) });
      return false;
    } finally {
      setSubmittingTaskLevel(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600 font-medium">
          <Loader2 className="h-5 w-5 animate-spin text-electric" />
          Loading your Korenta workspace...
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-600">
            Student Workspace
          </p>
          <h1 className="mt-1 text-3xl font-display font-extrabold text-[#0A0A0A]">
            Welcome, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">{user?.college_name}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user?.username && (
            <>
              <button
                type="button"
                onClick={handleCopyPortfolioLink}
                className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-300 hover:border-emerald-500 px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0B1120] transition shadow-sm"
              >
                {copiedPortfolio ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" />
                    Portfolio Link Copied!
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4 text-emerald-600" />
                    Copy My Portfolio Link
                  </>
                )}
              </button>
              <Link
                to={`/u/${user.username}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 px-3.5 py-2.5 text-xs font-bold text-emerald-800 transition"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View Portfolio
              </Link>
            </>
          )}
          {availableDomains.length > 0 && (
            <button
              type="button"
              onClick={() => setShowApplyPanel((prev) => !prev)}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-bold transition ${
                showApplyPanel
                  ? 'bg-slate-200 text-[#0A0A0A]'
                  : 'bg-[#0A0A0A] text-white hover:bg-[#10B981] hover:text-[#0A0A0A] shadow-sm'
              }`}
            >
              <Plus className="h-4 w-4" />
              {showApplyPanel && activeEnrollment ? 'Close Application' : 'Apply New Domain'}
            </button>
          )}
        </div>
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

      {/* Apply New Internship Panel */}
      {showApplyPanel && availableDomains.length > 0 && (
        <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-card">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-600 mb-2">
            <Sparkles className="h-4 w-4 text-amber-500" />
            Instant Offer Letter Generation
          </div>
          <h2 className="text-2xl font-display font-extrabold text-[#0A0A0A]">
            Apply for a Virtual Internship
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Select from 12 tracks and choose 1 Month (30 Days) or 3 Months (90 Days). Your Reference
            ID and corporate Offer Letter PDF will be generated immediately.
          </p>

          <form onSubmit={handleApply} className="mt-6 space-y-6">
            <div>
              <label className="block text-sm font-semibold text-[#0A0A0A] mb-3">
                1. Select Domain Track
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 max-h-[420px] overflow-y-auto pr-1">
                {availableDomains.map((dom) => {
                  const isSelected = String(dom.id) === applyDomainId;
                  return (
                    <button
                      key={dom.id}
                      type="button"
                      onClick={() => setApplyDomainId(String(dom.id))}
                      className={`text-left rounded-2xl border p-4 transition ${
                        isSelected
                          ? 'border-[#0A0A0A] bg-emerald-50 ring-2 ring-[#10B981]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="h-10 w-10 rounded-xl bg-[#0A0A0A] text-[#10B981] flex items-center justify-center mb-3">
                        <DomainIcon name={dom.icon_name} className="h-5 w-5" />
                      </div>
                      <p className="font-display font-bold text-sm text-[#0A0A0A]">{dom.title}</p>
                      <p className="mt-1 text-[11px] font-medium text-neutral-500">
                        {dom.category} · 5 Tasks
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div>
                <label className="block text-sm font-semibold text-[#0A0A0A] mb-2">
                  2. Choose Duration
                </label>
                <div className="inline-flex rounded-full bg-slate-100 p-1 border border-slate-200">
                  {[
                    { days: 30, label: '1 Month (5 Core Tasks)' },
                    { days: 90, label: '3 Months (5 + 1 Capstone)' },
                  ].map((opt) => (
                    <button
                      key={opt.days}
                      type="button"
                      onClick={() => setApplyDuration(opt.days)}
                      className={`rounded-full px-5 py-2 text-sm font-bold transition ${
                        applyDuration === opt.days
                          ? 'bg-white text-[#0A0A0A] shadow-sm'
                          : 'text-slate-500 hover:text-[#0A0A0A]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={applying || !applyDomainId}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 px-7 py-3.5 text-sm font-extrabold text-[#0A0A0A] shadow-md transition"
              >
                {applying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating Offer Letter...
                  </>
                ) : (
                  <>
                    <FileDown className="h-4 w-4" />
                    Apply Now &amp; Generate Offer Letter
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Enrollment Selector Tabs */}
      {enrollments.length > 1 && (
        <div className="flex flex-wrap gap-2.5">
          {enrollments.map((enr) => {
            const active = activeEnrollment?.id === enr.id;
            return (
              <button
                key={enr.id}
                onClick={() => {
                  setSelectedEnrollmentId(enr.id);
                  setShowApplyPanel(false);
                }}
                className={`inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? 'bg-[#0A0A0A] text-white border-[#0A0A0A] shadow-sm'
                    : 'bg-white text-[#0A0A0A] border-slate-200 hover:border-[#10B981]'
                }`}
              >
                <span>{enr.domain.title}</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    active ? 'bg-[#10B981] text-[#0A0A0A]' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {enr.duration_days === 90 ? '3 Mo' : enr.duration_days === 30 ? '1 Mo' : `${enr.duration_days}d`}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Enrollment Overview & Workspace */}
      {activeEnrollment ? (
        <div className="space-y-8">
          {/* Enrollment Hero Card */}
          <section className="rounded-3xl bg-[#0A0A0A] text-white p-6 sm:p-8 shadow-card relative overflow-hidden">
            <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#10B981]/20 blur-3xl pointer-events-none" />
            <div className="relative flex flex-col gap-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <StatusBadge status={activeEnrollment.status} />
                  <span className="font-mono text-xs font-semibold text-[#10B981] bg-white/10 border border-white/15 rounded-full px-3 py-1">
                    {activeEnrollment.enrollment_id}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-display font-extrabold">
                  {activeEnrollment.domain.title}
                </h2>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-neutral-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-[#10B981]" />
                    {formatDuration(activeEnrollment.duration_days)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-blue-400" />
                    {formatDate(activeEnrollment.start_date)} → {formatDate(activeEnrollment.end_date)}
                  </span>
                  {activeEnrollment.certificate_id && (
                    <span className="inline-flex items-center gap-1.5 font-mono font-bold text-emerald-400">
                      <ShieldCheck className="h-4 w-4" />
                      Cert: {activeEnrollment.certificate_id}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => handleDownloadOffer(activeEnrollment)}
                  disabled={downloadingKey === `offer-${activeEnrollment.id}`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-transparent bg-white text-[#0A0A0A] hover:bg-emerald-50 disabled:opacity-70 px-4 text-xs sm:text-sm font-bold leading-none transition whitespace-nowrap w-full sm:w-auto"
                >
                  {downloadingKey === `offer-${activeEnrollment.id}` ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4 shrink-0" />
                  )}
                  Offer Letter PDF
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadReportTemplate(activeEnrollment)}
                  disabled={downloadingKey === `report-${activeEnrollment.id}`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 disabled:opacity-70 text-white px-4 text-xs sm:text-sm font-bold leading-none transition whitespace-nowrap w-full sm:w-auto"
                >
                  {downloadingKey === `report-${activeEnrollment.id}` ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-400" />
                  )}
                  Report Template (.doc)
                </button>

                {activeEnrollment.status === 'approved' && activeEnrollment.certificate_id ? (
                  activeEnrollment.certificate_unlocked !== false ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDownloadCertificate(activeEnrollment)}
                        disabled={downloadingKey === `cert-${activeEnrollment.id}`}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-transparent bg-[#10B981] hover:bg-[#059669] disabled:opacity-70 text-[#0A0A0A] px-4 text-xs sm:text-sm font-extrabold leading-none transition shadow-md whitespace-nowrap w-full sm:w-auto"
                      >
                        {downloadingKey === `cert-${activeEnrollment.id}` ? (
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                        ) : (
                          <Award className="h-4 w-4 shrink-0" />
                        )}
                        Download Certificate PDF
                      </button>
                      <a
                        href={buildLinkedInAddCertUrl({
                          domainTitle: activeEnrollment.domain.title,
                          certId: activeEnrollment.certificate_id,
                          issueDateStr: activeEnrollment.certificate_issued_at,
                        })}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-transparent bg-[#0A66C2] hover:bg-[#004182] text-white px-4 text-xs sm:text-sm font-bold leading-none transition shadow-md whitespace-nowrap w-full sm:w-auto"
                      >
                        <Linkedin className="h-4 w-4 shrink-0" />
                        Add to LinkedIn Profile
                      </a>
                      <Link
                        to={`/verify?id=${encodeURIComponent(activeEnrollment.certificate_id)}`}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 px-4 text-xs sm:text-sm font-semibold leading-none transition whitespace-nowrap w-full sm:w-auto"
                      >
                        <ShieldCheck className="h-4 w-4 shrink-0" />
                        Verify Online
                      </Link>
                    </>
                  ) : (
                    <div className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-200 w-full sm:w-auto">
                      <Lock className="h-4 w-4 text-amber-400 shrink-0" />
                      <span>
                        Locked - ₹{activeEnrollment.certificate_price} required to unlock certificate
                      </span>
                      <span className="rounded-full bg-amber-400/20 border border-amber-300/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-200">
                        {activeEnrollment.payment_status || 'PENDING'}
                      </span>
                    </div>
                  )
                ) : (
                  <div className="inline-flex items-center justify-center gap-2 rounded-full border border-neutral-700 bg-neutral-900/70 px-4 py-2.5 text-xs font-semibold text-neutral-400 w-full sm:w-auto">
                    <Award className="h-4 w-4" />
                    Certificate unlocks on approval
                  </div>
                )}
              </div>
            </div>

            {activeEnrollment.admin_feedback && (
              <div
                className={`relative mt-6 rounded-2xl border px-4 py-3.5 text-sm ${
                  activeEnrollment.status === 'rejected'
                    ? 'bg-rose-500/15 border-rose-400/40 text-rose-100'
                    : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
                }`}
              >
                <p className="text-[11px] font-bold uppercase tracking-wider opacity-80 mb-1">
                  Admin Feedback
                </p>
                <p className="leading-relaxed">{activeEnrollment.admin_feedback}</p>
              </div>
            )}
          </section>

          {/* ================= MANDATORY LINKEDIN SHARE GATE ================= */}
          {!tasksUnlocked || showReplaceLinkedIn ? (
            <section className="rounded-3xl border-2 border-[#0A66C2]/30 bg-gradient-to-br from-[#F0F7FF] via-white to-[#FEFCE8] p-6 sm:p-8 shadow-card">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                <div className="flex items-start gap-4">
                  <div className="h-12 w-12 rounded-2xl bg-[#0A66C2] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Linkedin className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981] text-[#0A0A0A] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider mb-1.5">
                      Step 1 · Required to Unlock {requiredTasks} Tasks
                    </span>
                    <h3 className="text-xl sm:text-2xl font-display font-extrabold text-[#0A0A0A]">
                      Share Your Offer Letter on LinkedIn
                    </h3>
                    <p className="text-sm text-neutral-600 mt-1 max-w-2xl">
                      Post your downloaded Korenta Offer Letter on LinkedIn, then upload a
                      screenshot of your post below to immediately unlock all {requiredTasks}{' '}
                      {requiredTasks === 6 ? 'milestones (5 core + 1 capstone)' : 'core tasks'}.
                    </p>
                  </div>
                </div>
                {tasksUnlocked && showReplaceLinkedIn && (
                  <button
                    type="button"
                    onClick={() => setShowReplaceLinkedIn(false)}
                    className="text-xs font-bold text-neutral-500 hover:text-[#0A0A0A]"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Copy Caption */}
                <div className="lg:col-span-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-neutral-600">
                      1. Copy Ready-to-Post Caption
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyCaption}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                          copiedCaption
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#0A0A0A] hover:bg-neutral-800 text-white'
                        }`}
                      >
                        {copiedCaption ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Copied Caption!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy LinkedIn Post Caption
                          </>
                        )}
                      </button>
                      <a
                        href="https://www.linkedin.com/feed/?shareActive=true"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white px-3.5 py-1.5 text-xs font-bold transition whitespace-nowrap shadow-sm"
                      >
                        <Linkedin className="h-3.5 w-3.5" />
                        Post on LinkedIn
                        <ExternalLink className="h-3 w-3 opacity-85" />
                      </a>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white border border-neutral-200 p-4 text-xs sm:text-sm text-neutral-700 whitespace-pre-line leading-relaxed max-h-[240px] overflow-y-auto">
                    {buildLinkedInCaption(activeEnrollment)}
                  </div>

                  <p className="text-[11px] font-medium text-neutral-600">
                    Tip: Attach your downloaded Offer Letter PDF/image on LinkedIn, then paste your
                    post link on the right.
                  </p>
                </div>

                {/* Right: Upload Screenshot Form */}
                <form onSubmit={handleLinkedInUpload} className="lg:col-span-6 space-y-4">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-neutral-600">
                    2. Upload Post Screenshot &amp; Unlock
                  </p>

                  <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-neutral-300 hover:border-[#0A66C2] bg-white p-5 text-center transition">
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => setLinkedinFile(e.target.files?.[0] || null)}
                      className="sr-only"
                    />
                    {linkedinPreview ? (
                      <div className="space-y-2">
                        <img
                          src={linkedinPreview}
                          alt="LinkedIn screenshot preview"
                          className="mx-auto max-h-36 rounded-xl border border-neutral-200 object-contain"
                        />
                        <p className="text-xs font-semibold text-emerald-700">
                          {linkedinFile?.name} (Click to change)
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="mx-auto h-11 w-11 rounded-xl bg-blue-50 text-[#0A66C2] flex items-center justify-center">
                          <Upload className="h-5 w-5" />
                        </div>
                        <p className="text-sm font-bold text-[#0A0A0A]">
                          Click to upload screenshot
                        </p>
                        <p className="text-xs text-neutral-500">PNG, JPG, or WEBP (Max 5 MB)</p>
                      </div>
                    )}
                  </label>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1">
                      LinkedIn Post URL <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="url"
                      required
                      value={linkedinPostUrl}
                      onChange={(e) => setLinkedinPostUrl(e.target.value)}
                      placeholder="https://www.linkedin.com/posts/... or https://lnkd.in/..."
                      className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                        linkedinPostUrl.trim() && !isValidLinkedInPostUrl(linkedinPostUrl)
                          ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                          : 'border-neutral-300 focus:border-[#0A66C2] focus:ring-[#0A66C2]/20'
                      }`}
                    />
                    {linkedinPostUrl.trim() && !isValidLinkedInPostUrl(linkedinPostUrl) ? (
                      <p className="mt-1 text-[11px] font-medium text-rose-600">
                        Use a real post link containing{' '}
                        <span className="font-mono">linkedin.com/posts/</span>,{' '}
                        <span className="font-mono">linkedin.com/feed/update/</span>, or{' '}
                        <span className="font-mono">lnkd.in/</span>.
                      </p>
                    ) : (
                      <p className="mt-1 text-[11px] text-neutral-500">
                        Required: paste your published post URL (not your profile link).
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={
                      uploadingLinkedIn || !linkedinFile || !isValidLinkedInPostUrl(linkedinPostUrl)
                    }
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#10B981] hover:bg-[#059669] disabled:opacity-50 px-6 py-3.5 text-sm font-extrabold text-[#0A0A0A] shadow-md transition"
                  >
                    {uploadingLinkedIn ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Uploading &amp; Unlocking...
                      </>
                    ) : (
                      <>
                        <Unlock className="h-4 w-4" />
                        Submit Proof &amp; Unlock All {requiredTasks} Tasks
                      </>
                    )}
                  </button>
                </form>
              </div>
            </section>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Unlock className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-emerald-950">
                    LinkedIn Proof Submitted — All {requiredTasks} Tasks Unlocked!
                  </p>
                  <p className="text-xs text-emerald-700">
                    Status:{' '}
                    <span className="font-bold capitalize">
                      {activeEnrollment.linkedin_status}
                    </span>
                    {activeEnrollment.linkedin_submitted_at &&
                      ` • ${new Date(activeEnrollment.linkedin_submitted_at).toLocaleDateString('en-IN')}`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeEnrollment.linkedin_screenshot_path && (
                  <a
                    href={fullAssetUrl(activeEnrollment.linkedin_screenshot_path)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-white border border-emerald-300 px-3.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    View Screenshot
                  </a>
                )}
                {activeEnrollment.linkedin_post_url && (
                  <a
                    href={activeEnrollment.linkedin_post_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-white border border-emerald-300 px-3.5 py-1.5 text-xs font-bold text-[#0A66C2] hover:bg-blue-50 transition"
                  >
                    <Linkedin className="h-3.5 w-3.5" />
                    Post Link
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setShowReplaceLinkedIn(true)}
                  className="text-xs font-semibold text-emerald-800 underline px-2"
                >
                  Update
                </button>
              </div>
            </div>
          )}

          {/* Main Structured Milestone Submission Section */}
          <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-xl font-display font-bold text-[#0B1120]">
                    {requiredTasks === 6
                      ? '6 Milestone Tasks (5 Core + 1 Capstone)'
                      : '5 Core Milestone Tasks'}
                  </h3>
                  {tasksUnlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700 shrink-0">
                      <Unlock className="h-3.5 w-3.5" />
                      Unlocked
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 border border-neutral-300 px-3 py-1 text-xs font-bold text-neutral-600 shrink-0">
                      <Lock className="h-3.5 w-3.5" />
                      Locked
                    </span>
                  )}
                </div>
                <p className="text-sm text-neutral-600 mt-1">
                  {tasksUnlocked
                    ? 'Submit each task with your GitHub Repo URL. Public, non-empty, unique repositories are auto-approved instantly!'
                    : `Upload your LinkedIn post screenshot above to unlock all ${requiredTasks} milestones.`}
                </p>
              </div>

              {tasksUnlocked && (
                <div className="sm:w-64 shrink-0 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#0B1120]">
                    <span>Progress</span>
                    <span className="text-emerald-700 tabular-nums">
                      {activeEnrollment.verified_tasks_count || 0} / {requiredTasks} Verified
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all duration-500"
                      style={{
                        width: `${Math.min(100, ((activeEnrollment.verified_tasks_count || 0) / requiredTasks) * 100)}%`,
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 text-[11px] text-slate-500">
                    <span>{activeEnrollment.submitted_tasks_count || 0} submitted</span>
                    {(activeEnrollment.changes_requested_count || 0) > 0 && (
                      <span className="font-bold text-rose-600">
                        {activeEnrollment.changes_requested_count} changes requested
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {activeEnrollment.status === 'approved' && activeEnrollment.certificate_id && activeEnrollment.certificate_unlocked === false && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                    <Lock className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display font-bold text-amber-950 text-sm">
                      Locked - ₹{activeEnrollment.certificate_price} required to unlock certificate
                    </p>
                    <p className="text-xs text-amber-800 mt-0.5">
                      Your internship tasks are approved and Certificate ID{' '}
                      <span className="font-mono font-bold">{activeEnrollment.certificate_id}</span> is
                      reserved. Payment status:{' '}
                      <span className="font-bold uppercase">{activeEnrollment.payment_status}</span>.
                      Your Offer Letter PDF is always available to download.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {activeEnrollment.domain.tasks.map((task) => {
                const taskSub = (activeEnrollment.task_submissions || []).find(
                  (t) => t.task_level === task.level
                );
                return (
                  <TaskSubmissionCard
                    key={task.id}
                    task={task}
                    domain={activeEnrollment.domain}
                    submission={taskSub}
                    tasksUnlocked={tasksUnlocked}
                    enrollmentApproved={activeEnrollment.status === 'approved'}
                    submitting={submittingTaskLevel === task.level}
                    requiredTasksCount={requiredTasks}
                    onSubmitTask={handleSubmitSingleTask}
                  />
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        !showApplyPanel && (
          <div className="bg-white rounded-3xl border border-neutral-200 p-12 text-center shadow-sm">
            <h3 className="text-xl font-bold text-[#0A0A0A]">No active internships yet</h3>
            <p className="mt-2 text-sm text-neutral-600">
              Select a domain to get your instant Offer Letter PDF.
            </p>
            <button
              onClick={() => setShowApplyPanel(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#10B981] px-6 py-2.5 text-sm font-extrabold text-[#0A0A0A]"
            >
              <Plus className="h-4 w-4" />
              Apply Now
            </button>
          </div>
        )
      )}
      {/* Growth, Referral & Optional Upgrades */}
      <WorkspaceGrowthSections activeEnrollmentId={activeEnrollment?.id} />
      <WhatsAppButton />
    </div>
  );
}
