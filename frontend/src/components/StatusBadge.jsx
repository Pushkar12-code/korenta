import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileCheck2,
  Lock,
  Sparkles,
  Unlock,
} from 'lucide-react';

const STATUS_META = {
  // Enrollment statuses
  enrolled: {
    label: 'Enrolled',
    className: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: FileCheck2,
  },
  submitted: {
    label: 'Submitted / Under Review',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Clock,
  },
  approved: {
    label: 'Approved',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: AlertCircle,
  },

  // Per-task statuses
  LOCKED: {
    label: 'Locked',
    className: 'bg-slate-100 text-slate-600 border-slate-300',
    icon: Lock,
  },
  UNLOCKED: {
    label: 'Unlocked',
    className: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    icon: Unlock,
  },
  SUBMITTED: {
    label: 'Submitted',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Clock,
  },
  AUTO_APPROVED: {
    label: 'Auto-Approved',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: Sparkles,
  },
  APPROVED: {
    label: 'Approved',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    icon: CheckCircle2,
  },
  CHANGES_REQUESTED: {
    label: 'Changes Requested',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: AlertCircle,
  },
};

export default function StatusBadge({ status, compact = false }) {
  const meta = STATUS_META[status] || STATUS_META.enrolled;
  const Icon = meta.icon;
  const label = compact && status === 'submitted' ? 'Under Review' : meta.label;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap ${meta.className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {label}
    </span>
  );
}
