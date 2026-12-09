import { CheckCircle2, Clock, Eye, UserCheck, Wrench, XCircle } from 'lucide-react';
import { ComplaintPriority, ComplaintStatus } from '../types';

export function StatusLabel({ status }: { status: ComplaintStatus }) {
  const config: Record<
    ComplaintStatus,
    { color: string; Icon: typeof Clock }
  > = {
    Submitted: { color: 'text-slate-700', Icon: Clock },
    Acknowledged: { color: 'text-sky-700', Icon: Eye },
    Assigned: { color: 'text-indigo-700', Icon: UserCheck },
    'In Progress': { color: 'text-amber-700', Icon: Wrench },
    Resolved: { color: 'text-emerald-700', Icon: CheckCircle2 },
    Rejected: { color: 'text-red-700', Icon: XCircle },
  };

  const { color, Icon } = config[status] || config.Submitted;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
}

export function PriorityText({ priority }: { priority: ComplaintPriority }) {
  const colorMap: Record<ComplaintPriority, string> = {
    Low: 'text-slate-600',
    Medium: 'text-sky-700',
    High: 'text-amber-700',
    Critical: 'text-red-700 font-semibold',
  };

  return (
    <span className={`text-xs font-medium whitespace-nowrap ${colorMap[priority] || 'text-slate-700'}`}>
      {priority} Priority
    </span>
  );
}
