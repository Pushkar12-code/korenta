import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ExternalLink,
  FileDown,
  Github,
  Image as ImageIcon,
  Linkedin,
  Loader2,
  Lock,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import StatusBadge from './StatusBadge';

export default function StudentReviewModal({
  studentGroup,
  initialEnrollmentId,
  fullAssetUrl,
  onClose,
  onApproveAll,
  onReviewTask,
  onUpdatePaymentStatus,
  onPreviewScreenshot,
  onDownloadPdf,
  onRejectEnrollment,
  busyId,
}) {
  const [selectedId, setSelectedId] = useState(
    initialEnrollmentId || studentGroup.enrollments[0]?.id
  );
  const [feedbackInputs, setFeedbackInputs] = useState({});
  const [openChangeBox, setOpenChangeBox] = useState(null);
  const [showApproveWarning, setShowApproveWarning] = useState(false);

  const enrollment =
    studentGroup.enrollments.find((e) => e.id === selectedId) ||
    studentGroup.enrollments[0];

  if (!enrollment) return null;

  const requiredCount =
    enrollment.required_tasks_count || (enrollment.duration_days === 90 ? 6 : 5);
  const taskSubMap = new Map(
    (enrollment.task_submissions || []).map((t) => [t.task_level, t])
  );
  const tasksList =
    enrollment.domain_tasks && enrollment.domain_tasks.length > 0
      ? enrollment.domain_tasks
      : Array.from({ length: requiredCount }, (_, idx) => ({
          id: idx + 1,
          level: idx + 1,
          title:
            idx + 1 === 6
              ? 'Capstone / Major Project (3-Month Track)'
              : `Milestone Task ${idx + 1}`,
          deliverables: '',
        }));

  const screenshotUrl = fullAssetUrl(enrollment.linkedin_screenshot_path);
  const isBusy = busyId === enrollment.id;
  const isTaskBusy = (lvl) => busyId === `task-${enrollment.id}-${lvl}`;
  const isPayBusy = busyId === `pay-${enrollment.id}`;
  const verifiedCount = enrollment.verified_tasks_count || 0;
  const submittedCount = enrollment.submitted_tasks_count || 0;
  const allRequiredVerified = verifiedCount >= requiredCount;

  const handleApproveAllClick = () => {
    if (allRequiredVerified) {
      onApproveAll(enrollment);
    } else {
      setShowApproveWarning(true);
    }
  };

  const handleTaskAction = async (level, action) => {
    const feedback = (feedbackInputs[level] || '').trim() || undefined;
    const ok = await onReviewTask(enrollment.id, level, action, feedback);
    if (ok) {
      setOpenChangeBox(null);
      setFeedbackInputs((prev) => ({ ...prev, [level]: '' }));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/75 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-4 bg-[#0B1120] text-white flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-display font-extrabold">
                {studentGroup.student_name}
              </h2>
              <StatusBadge status={enrollment.status} compact />
              {enrollment.certificate_id && (
                <Link
                  to={`/verify?id=${encodeURIComponent(enrollment.certificate_id)}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30"
                >
                  {enrollment.certificate_id}
                  <ExternalLink className="h-3 w-3" />
                </Link>
              )}
            </div>
            <p className="text-xs text-slate-300">
              {studentGroup.student_email}
              {studentGroup.student_mobile ? ` • ${studentGroup.student_mobile}` : ''}
              {' • '}
              {studentGroup.college_name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-300 hover:bg-white/10 hover:text-white transition"
            aria-label="Close review modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Track Switcher (if multiple enrollments for same student) */}
        {studentGroup.enrollments.length > 1 && (
          <div className="px-6 py-2.5 bg-slate-100 border-b border-slate-200 flex flex-wrap gap-2 shrink-0">
            {studentGroup.enrollments.map((enr) => (
              <button
                key={enr.id}
                type="button"
                onClick={() => setSelectedId(enr.id)}
                className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                  enr.id === enrollment.id
                    ? 'bg-[#0B1120] text-white'
                    : 'bg-white border border-slate-300 text-slate-700 hover:border-[#0B1120]'
                }`}
              >
                {enr.domain_title} ({enr.verified_tasks_count || 0}/
                {enr.required_tasks_count || (enr.duration_days === 90 ? 6 : 5)})
              </button>
            ))}
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-slate-50/70">
          {/* Quick Info & LinkedIn / Payment Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Track &amp; Reference
              </p>
              <p className="font-bold text-sm text-[#0B1120]">{enrollment.domain_title}</p>
              <p className="text-xs text-slate-500 font-mono">
                {enrollment.enrollment_id} •{' '}
                {enrollment.duration_days === 90
                  ? '3 Months'
                  : enrollment.duration_days === 30
                    ? '1 Month'
                    : `${enrollment.duration_days} Days`}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                LinkedIn Gate
              </p>
              {enrollment.linkedin_shared ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 capitalize">
                    <CheckCircle2 className="h-3 w-3" />
                    {enrollment.linkedin_status}
                  </span>
                  {screenshotUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onPreviewScreenshot({
                          studentName: studentGroup.student_name,
                          url: screenshotUrl,
                          postUrl: enrollment.linkedin_post_url,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-300 hover:border-[#0B1120] px-2 py-1 text-[11px] font-semibold text-[#0B1120]"
                    >
                      <ImageIcon className="h-3 w-3 text-[#0A66C2]" />
                      Screenshot
                    </button>
                  )}
                  {enrollment.linkedin_post_url && (
                    <a
                      href={enrollment.linkedin_post_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-50 border border-blue-200 px-2 py-1 text-[11px] font-semibold text-[#0A66C2]"
                    >
                      <Linkedin className="h-3 w-3" />
                      Post
                    </a>
                  )}
                </div>
              ) : (
                <span className="text-xs font-semibold text-slate-500">Pending LinkedIn share</span>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Certificate Payment
                </p>
                <span className="text-[11px] font-bold text-slate-700">
                  {enrollment.certificate_price > 0
                    ? `₹${enrollment.certificate_price}`
                    : 'Free (₹0)'}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['FREE', 'PENDING', 'PAID'].map((st) => {
                  const active = (enrollment.payment_status || 'FREE') === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      disabled={isPayBusy}
                      onClick={() => onUpdatePaymentStatus(enrollment.id, st)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider border transition ${
                        active
                          ? st === 'PAID' || st === 'FREE'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-amber-500 text-white border-amber-500'
                          : 'bg-white text-slate-600 border-slate-300 hover:border-[#0B1120]'
                      }`}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* All 5 Milestone Tasks in One Single Screen */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-600">
                {requiredCount === 6
                  ? 'All 6 Milestone Tasks (5 Core + 1 Capstone)'
                  : 'All 5 Core Milestone Tasks'}
              </h3>
              <span className="text-xs font-bold text-emerald-700">
                {enrollment.verified_tasks_count || 0} / {requiredCount} Verified •{' '}
                {enrollment.submitted_tasks_count || 0} Submitted
              </span>
            </div>

            {tasksList.map((task) => {
              const sub = taskSubMap.get(task.level);
              const tStatus = !enrollment.linkedin_shared
                ? 'LOCKED'
                : sub?.status || 'UNLOCKED';
              const busy = isTaskBusy(task.level);

              return (
                <div
                  key={task.level}
                  className={`rounded-2xl border bg-white p-4 sm:p-5 space-y-3 ${
                    tStatus === 'CHANGES_REQUESTED'
                      ? 'border-rose-300'
                      : tStatus === 'AUTO_APPROVED' || tStatus === 'APPROVED'
                        ? 'border-emerald-200'
                        : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                            task.level === 6
                              ? 'bg-gradient-to-r from-[#0B1120] to-emerald-900 text-cyan-300'
                              : 'bg-[#0B1120] text-[#10B981]'
                          }`}
                        >
                          {task.level === 6 ? 'Task 6 · Capstone' : `Task ${task.level}`}
                        </span>
                        <StatusBadge status={tStatus} />
                      </div>
                      <h4 className="font-display font-bold text-sm sm:text-base text-[#0B1120]">
                        {task.title}
                      </h4>
                    </div>

                    {sub && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {tStatus !== 'APPROVED' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleTaskAction(task.level, 'approve')}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white px-2.5 py-1.5 text-xs font-bold transition"
                          >
                            {busy ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3 w-3" />
                            )}
                            Approve
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            setOpenChangeBox((prev) =>
                              prev === task.level ? null : task.level
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 px-2.5 py-1.5 text-xs font-bold transition"
                        >
                          <XCircle className="h-3 w-3" />
                          Request Changes
                        </button>
                      </div>
                    )}
                  </div>

                  {sub ? (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={sub.github_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1120] hover:bg-slate-700 text-white px-3 py-1.5 text-xs font-semibold transition"
                        >
                          <Github className="h-3.5 w-3.5" />
                          GitHub Repo
                          <ExternalLink className="h-3 w-3 opacity-70" />
                        </a>
                        {sub.demo_url && (
                          <a
                            href={sub.demo_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 px-3 py-1.5 text-xs font-semibold transition"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Live Demo
                          </a>
                        )}
                        {sub.linkedin_url && (
                          <a
                            href={sub.linkedin_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 border border-blue-200 text-[#0A66C2] hover:bg-blue-100 px-3 py-1.5 text-xs font-semibold transition"
                          >
                            <Linkedin className="h-3.5 w-3.5" />
                            LinkedIn Post
                          </a>
                        )}
                      </div>

                      {sub.summary && (
                        <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200/70 rounded-xl px-3.5 py-2.5 leading-relaxed">
                          {sub.summary}
                        </p>
                      )}

                      {sub.verification_reason && (
                        <div
                          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                            sub.status === 'CHANGES_REQUESTED'
                              ? 'bg-rose-50 border-rose-200 text-rose-800'
                              : sub.status === 'AUTO_APPROVED' || sub.status === 'APPROVED'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-amber-50 border-amber-200 text-amber-800'
                          }`}
                        >
                          {sub.status === 'CHANGES_REQUESTED' ? (
                            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                          ) : sub.status === 'AUTO_APPROVED' ? (
                            <Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                          )}
                          <span>{sub.verification_reason}</span>
                        </div>
                      )}

                      {openChangeBox === task.level && (
                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            type="text"
                            value={feedbackInputs[task.level] || ''}
                            onChange={(e) =>
                              setFeedbackInputs((prev) => ({
                                ...prev,
                                [task.level]: e.target.value,
                              }))
                            }
                            placeholder="Reason for requesting changes..."
                            className="flex-1 rounded-xl border border-rose-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-rose-200"
                          />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleTaskAction(task.level, 'request_changes')}
                            className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 text-xs font-bold shrink-0"
                          >
                            Send Feedback
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs italic text-slate-400">
                      {!enrollment.linkedin_shared
                        ? 'Locked until student uploads LinkedIn onboarding screenshot.'
                        : 'Not submitted yet.'}
                    </p>
                  )}
                </div>
              );
            })}

            {/* Legacy single-submission fallback display (if present) */}
            {enrollment.latest_submission && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-4 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Legacy Combined Submission
                </p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={enrollment.latest_submission.github_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0B1120] text-white px-2.5 py-1 text-xs font-semibold"
                  >
                    <Github className="h-3.5 w-3.5" />
                    GitHub
                  </a>
                  <a
                    href={enrollment.latest_submission.demo_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 px-2.5 py-1 text-xs font-semibold"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Demo
                  </a>
                </div>
                {enrollment.latest_submission.notes && (
                  <p className="text-xs text-slate-600">{enrollment.latest_submission.notes}</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Bottom Action Bar */}
        <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onDownloadPdf(
                  `/api/enrollments/${enrollment.id}/offer-letter`,
                  `Korenta_Offer_Letter_${enrollment.enrollment_id}.pdf`
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 hover:border-[#0B1120] px-3.5 py-2 text-xs font-bold text-[#0B1120] transition"
            >
              <FileDown className="h-3.5 w-3.5" />
              Offer Letter (Free)
            </button>
            {enrollment.status === 'approved' && enrollment.certificate_id && (
              <button
                type="button"
                onClick={() =>
                  onDownloadPdf(
                    `/api/enrollments/${enrollment.id}/certificate`,
                    `Korenta_Certificate_${enrollment.certificate_id}.pdf`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1120] hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-bold transition"
              >
                {enrollment.certificate_unlocked ? (
                  <Award className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-amber-400" />
                )}
                Preview Certificate
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {enrollment.status !== 'rejected' && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onRejectEnrollment(enrollment)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 px-3.5 py-2 text-xs font-bold transition"
              >
                <XCircle className="h-3.5 w-3.5" />
                Reject Track
              </button>
            )}
            <button
              type="button"
              disabled={isBusy}
              onClick={handleApproveAllClick}
              className={`inline-flex items-center gap-2 rounded-xl disabled:opacity-60 px-5 py-2.5 text-xs sm:text-sm font-extrabold shadow-sm transition ${
                allRequiredVerified
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-amber-500 hover:bg-amber-600 text-[#0B1120]'
              }`}
            >
              {isBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Approving...
                </>
              ) : allRequiredVerified ? (
                <>
                  <Award className="h-4 w-4" />
                  {enrollment.status === 'approved' && enrollment.certificate_id
                    ? 'Approve All Tasks (Cert Issued)'
                    : 'Approve All & Issue Certificate'}
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4" />
                  {enrollment.status === 'approved' && enrollment.certificate_id
                    ? `Approve (${verifiedCount}/${requiredCount} Verified)`
                    : `Approve All (${verifiedCount}/${requiredCount} Verified)`}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Guardrail Warning Confirmation Modal when tasks are incomplete */}
        {showApproveWarning && (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0B1120]/70 backdrop-blur-sm px-4"
            onClick={() => setShowApproveWarning(false)}
          >
            <div
              className="w-full max-w-md bg-white rounded-2xl border border-amber-300 p-6 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <div className="h-11 w-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-lg font-display font-extrabold text-[#0B1120]">
                    Incomplete Tasks Warning
                  </h3>
                  <p className="text-xs font-bold text-amber-800 mt-0.5">
                    {verifiedCount} / {requiredCount} Tasks Verified • {submittedCount} Submitted
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                <strong>{studentGroup.student_name}</strong> has not completed/verified all{' '}
                <strong>{requiredCount} required tasks</strong> for{' '}
                <strong>{enrollment.domain_title}</strong>. Are you sure you want to override this
                guardrail and issue an official Certificate ID now?
              </p>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowApproveWarning(false)}
                  className="rounded-xl border border-slate-300 hover:bg-slate-50 px-4 py-2 text-xs font-bold text-[#0B1120] transition"
                >
                  Cancel — Review Tasks
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={async () => {
                    setShowApproveWarning(false);
                    await onApproveAll(enrollment);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 px-4 py-2 text-xs font-extrabold text-white transition"
                >
                  <Award className="h-3.5 w-3.5" />
                  Approve Anyway &amp; Issue Cert
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
