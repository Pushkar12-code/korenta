import { CheckCircle2, Clock, FileCheck2, AlertCircle } from 'lucide-react';

const STATUS_META = {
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
