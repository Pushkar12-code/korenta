import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Clock,
  ExternalLink,
  Github,
  Linkedin,
  ListChecks,
  Loader2,
  Lock,
  Pencil,
  Send,
  Sparkles,
  Wrench,
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import { buildTaskGuide } from '../utils/taskGuides';

const GITHUB_REPO_PATTERN = /^https?:\/\/(?:www\.)?github\.com\/[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9_.-]+(?:\/.*)?$/i;

export default function TaskSubmissionCard({
  task,
  domain,
  submission,
  tasksUnlocked,
  enrollmentApproved,
  submitting,
  requiredTasksCount = 5,
  onSubmitTask,
}) {
  const guide = buildTaskGuide(task, domain, requiredTasksCount);
  const status = !tasksUnlocked
    ? 'LOCKED'
    : submission?.status || 'UNLOCKED';

  const canEdit =
    tasksUnlocked &&
    !enrollmentApproved &&
    status !== 'APPROVED';

  const [editing, setEditing] = useState(
    !submission || submission.status === 'CHANGES_REQUESTED'
  );
  const [githubUrl, setGithubUrl] = useState(submission?.github_url || '');
  const [demoUrl, setDemoUrl] = useState(submission?.demo_url || '');
  const [linkedinUrl, setLinkedinUrl] = useState(submission?.linkedin_url || '');
  const [summary, setSummary] = useState(submission?.summary || '');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    setGithubUrl(submission?.github_url || '');
    setDemoUrl(submission?.demo_url || '');
    setLinkedinUrl(submission?.linkedin_url || '');
    setSummary(submission?.summary || '');
    if (!submission) {
      setEditing(true);
    } else if (submission.status === 'CHANGES_REQUESTED') {
      setEditing(true);
    } else {
      setEditing(false);
    }
    setValidationError('');
  }, [submission?.id, submission?.updated_at, submission?.status]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');
    const trimmedGh = githubUrl.trim();
    if (!GITHUB_REPO_PATTERN.test(trimmedGh)) {
      setValidationError(
        'Enter a valid GitHub repository URL (e.g., https://github.com/username/project-name).'
      );
      return;
    }
    if (demoUrl.trim() && !/^https?:\/\//i.test(demoUrl.trim())) {
      setValidationError('Live Demo URL must start with http:// or https://');
      return;
    }
    if (linkedinUrl.trim() && !/^https?:\/\//i.test(linkedinUrl.trim())) {
      setValidationError('LinkedIn Post URL must start with http:// or https://');
      return;
    }
    if (summary.trim().length < 10) {
      setValidationError('Please write a short project summary (at least 10 characters).');
      return;
    }

    const ok = await onSubmitTask(task.level, {
      github_url: trimmedGh,
      demo_url: demoUrl.trim() || null,
      linkedin_url: linkedinUrl.trim() || null,
      summary: summary.trim(),
    });
    if (ok) {
      // useEffect will collapse if AUTO_APPROVED/SUBMITTED or keep open if CHANGES_REQUESTED
    }
  };

  const borderTone =
    status === 'AUTO_APPROVED' || status === 'APPROVED'
      ? 'border-emerald-200'
      : status === 'CHANGES_REQUESTED'
        ? 'border-rose-300'
        : status === 'SUBMITTED'
          ? 'border-amber-200'
          : 'border-slate-200';

  return (
    <div
      className={`relative rounded-2xl border p-5 sm:p-6 transition ${
        tasksUnlocked
          ? `bg-white ${borderTone} shadow-sm space-y-4`
          : 'bg-neutral-50 border-neutral-200 overflow-hidden'
      }`}
    >
      <div className={tasksUnlocked ? 'space-y-4' : 'blur-[3px] select-none opacity-55 space-y-2.5'}>
        {/* Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                task.level === 6
                  ? 'bg-gradient-to-r from-[#0B1120] to-emerald-900 text-cyan-300 ring-1 ring-cyan-400/50'
                  : 'bg-[#0B1120] text-[#10B981]'
              }`}
            >
              {task.level === 6
                ? 'Sprint 6 · Capstone'
                : task.level === 5 && requiredTasksCount === 5
                  ? 'Sprint 5 · Final Release'
                  : `Sprint ${task.level}`}
            </span>
            <StatusBadge status={status} />
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-500">
            <Clock className="h-3.5 w-3.5" />
            Est. {task.estimated_hours} hrs
          </span>
        </div>

        {/* Rich Beginner-Friendly Corporate Sprint Ticket */}
        <div className="space-y-3.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center rounded-md bg-slate-100 border border-slate-300 px-2.5 py-0.5 font-mono text-xs font-bold tracking-tight text-[#0B1120] shrink-0">
              {guide.ticketId}
            </span>
            <h4 className="text-base sm:text-lg font-display font-bold text-[#0B1120] leading-snug break-words min-w-0">
              {task.title}
            </h4>
          </div>

          {guide.role && (
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-50/80 border border-cyan-200/80 px-3 py-1 text-[11px] font-bold text-cyan-900">
              <span className="uppercase tracking-wider text-cyan-700">Role:</span>
              <span className="break-words">{guide.role}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
            {/* 1. Scenario / Client Brief */}
            <div className="rounded-xl bg-slate-50 border border-slate-200/90 p-4 space-y-1.5 md:col-span-2 min-w-0">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                {guide.scenario ? 'Scenario' : 'What to Build'}
              </p>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line break-words">
                {guide.whatToBuild}
              </p>
            </div>

            {/* 2. What to Build (Deliverables) */}
            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-2 min-w-0">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0B1120]">
                <ListChecks className="h-3.5 w-3.5 text-cyan-600 shrink-0" />
                What to Build (Deliverables)
              </p>
              <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed list-disc pl-4 break-words">
                {guide.keyRequirements.map((req) => (
                  <li key={req} className="break-words">
                    {req}
                  </li>
                ))}
              </ul>
            </div>

            {/* 3. Recommended Tools & Tech */}
            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-2.5 min-w-0">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0B1120]">
                <Wrench className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                Recommended Tools &amp; Tech
              </p>
              <div className="flex flex-wrap gap-1.5">
                {guide.recommendedTools.map((tool) => (
                  <span
                    key={tool}
                    className="rounded-lg bg-emerald-50/80 border border-emerald-200/80 px-2.5 py-1 text-[11px] font-semibold text-emerald-900"
                  >
                    {tool}
                  </span>
                ))}
              </div>
              <p className="text-[11px] text-slate-500">
                Tip: All listed tools have free student tiers.
              </p>
            </div>

            {/* 4. Submission Checklist */}
            <div className="rounded-xl bg-emerald-50/45 border border-emerald-200/80 p-4 space-y-2 md:col-span-2 min-w-0">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
                <CheckSquare className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                Submission Checklist
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 leading-relaxed">
                {guide.submissionChecklist.map((item) => {
                  const isOptionalBonus = item.toUpperCase().startsWith('OPTIONAL');
                  return (
                    <li
                      key={item}
                      className={`flex items-start gap-2 rounded-lg p-2 break-words min-w-0 ${
                        isOptionalBonus
                          ? 'bg-amber-50 border border-amber-200 text-amber-950 sm:col-span-2'
                          : ''
                      }`}
                    >
                      {isOptionalBonus ? (
                        <Sparkles className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      )}
                      <span className="break-words min-w-0">{item}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        {/* Automated Verification / Reviewer Reason */}
        {tasksUnlocked && submission?.verification_reason && (
          <div
            className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs leading-relaxed ${
              submission.status === 'CHANGES_REQUESTED'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : submission.status === 'AUTO_APPROVED' || submission.status === 'APPROVED'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            {submission.status === 'CHANGES_REQUESTED' ? (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
            ) : submission.status === 'AUTO_APPROVED' ? (
              <Sparkles className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
            ) : submission.status === 'APPROVED' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
            ) : (
              <Clock className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            )}
            <div>
              <p className="font-bold">
                {submission.status === 'CHANGES_REQUESTED'
                  ? 'Action Needed — Changes Requested'
                  : submission.status === 'AUTO_APPROVED'
                    ? 'Automated GitHub Check Passed'
                    : submission.status === 'APPROVED'
                      ? 'Approved by Reviewer'
                      : 'Queued for Review'}
              </p>
              <p className="mt-0.5">{submission.verification_reason}</p>
            </div>
          </div>
        )}

        {/* Saved Submission Summary (when collapsed) */}
        {tasksUnlocked && submission && !editing && (
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <a
                  href={submission.github_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1120] hover:bg-slate-700 text-white px-3 py-1.5 text-xs font-semibold transition"
                >
                  <Github className="h-3.5 w-3.5" />
                  GitHub Repo
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </a>
                {submission.demo_url && (
                  <a
                    href={submission.demo_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 px-3 py-1.5 text-xs font-semibold transition"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Live Demo
                  </a>
                )}
                {submission.linkedin_url && (
                  <a
                    href={submission.linkedin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 border border-blue-200 text-[#0A66C2] hover:bg-blue-100 px-3 py-1.5 text-xs font-semibold transition"
                  >
                    <Linkedin className="h-3.5 w-3.5" />
                    LinkedIn Post
                  </a>
                )}
              </div>

              {canEdit && (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:border-[#0B1120] px-2.5 py-1.5 text-xs font-semibold text-[#0B1120] transition"
                >
                  <Pencil className="h-3 w-3" />
                  Edit / Resubmit
                </button>
              )}
            </div>

            {submission.summary && (
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                {submission.summary}
              </p>
            )}
            <p className="text-[11px] text-slate-400">
              Submitted {new Date(submission.submitted_at).toLocaleString('en-IN')}
            </p>
          </div>
        )}

        {/* Structured Submission Form */}
        {tasksUnlocked && editing && canEdit && (
          <form
            onSubmit={handleSubmit}
            className="rounded-xl bg-slate-50/80 border border-slate-200 p-4 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                {submission ? `Update & Resubmit Task ${task.level}` : `Submit Task ${task.level}`}
              </p>
              {submission && submission.status !== 'CHANGES_REQUESTED' && (
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="text-xs font-semibold text-slate-500 hover:text-[#0B1120]"
                >
                  Cancel
                </button>
              )}
            </div>

            {validationError && (
              <div className="flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0B1120] mb-1">
                  GitHub Repository URL <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Github className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    required
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username/task-repo"
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs sm:text-sm focus:border-[#0B1120] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
                <p className="mt-1 text-[10px] text-slate-500">
                  Checked automatically: valid URL, public &amp; reachable, non-empty, and unique.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B1120] mb-1">
                  Live Demo URL <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="url"
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  placeholder="https://your-demo.vercel.app"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#0B1120] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B1120] mb-1">
                  LinkedIn Post URL <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://www.linkedin.com/posts/..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#0B1120] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0B1120] mb-1">
                  Standup Note / Short Summary <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder={"What I built: ...\nWhat was tricky: ...\nWhat's next: ..."}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#0B1120] focus:outline-none focus:ring-2 focus:ring-emerald-500/40 resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 px-5 py-2 text-xs sm:text-sm font-extrabold text-[#0B1120] shadow-sm transition"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Checking GitHub...
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    {submission?.status === 'CHANGES_REQUESTED'
                      ? `Resubmit Task ${task.level}`
                      : submission
                        ? `Update Task ${task.level}`
                        : `Submit Task ${task.level}`}
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Lock overlay */}
      {!tasksUnlocked && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/40 backdrop-blur-[1px]">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#0B1120] text-white px-4 py-2 text-xs font-bold shadow-lg">
            <Lock className="h-3.5 w-3.5 text-[#10B981]" />
            Task {task.level} Locked — Share Offer Letter on LinkedIn
          </div>
        </div>
      )}
    </div>
  );
}
