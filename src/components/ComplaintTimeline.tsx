import { CheckCircle2, Circle, XCircle } from 'lucide-react';
import { ComplaintRemark, ComplaintStatus } from '../types';

const PIPELINE_STEPS: ComplaintStatus[] = [
  'Submitted',
  'Acknowledged',
  'Assigned',
  'In Progress',
  'Resolved',
];

export function ComplaintTimeline({
  currentStatus,
  remarks,
}: {
  currentStatus: ComplaintStatus;
  remarks: ComplaintRemark[];
}) {
  const isRejected = currentStatus === 'Rejected';
  const activeStepIndex = isRejected
    ? 1
    : Math.max(0, PIPELINE_STEPS.indexOf(currentStatus));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {PIPELINE_STEPS.map((step, idx) => {
          const isCompleted = !isRejected && idx <= activeStepIndex;
          const isCurrent = !isRejected && step === currentStatus;
          const showRejectedHere = isRejected && idx === 1;

          return (
            <div
              key={step}
              className={`p-3 rounded-lg border transition-colors ${
                showRejectedHere
                  ? 'border-red-300 bg-red-50/70'
                  : isCurrent
                    ? 'border-emerald-600 bg-emerald-50/60'
                    : isCompleted
                      ? 'border-emerald-200 bg-white'
                      : 'border-slate-200 bg-slate-50/70'
              }`}
            >
              <div className="flex items-center gap-2">
                {showRejectedHere ? (
                  <XCircle className="w-4 h-4 text-red-700 shrink-0" />
                ) : isCompleted ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                )}
                <span
                  className={`text-xs font-semibold ${
                    showRejectedHere
                      ? 'text-red-800'
                      : isCompleted
                        ? 'text-slate-900'
                        : 'text-slate-500'
                  }`}
                >
                  {showRejectedHere ? 'Rejected' : step}
                </span>
              </div>
              <p className="mt-1 text-[11px] font-mono tabular-nums text-slate-500">
                Stage 0{idx + 1}
              </p>
            </div>
          );
        })}
      </div>

      <div className="border-t border-slate-200 pt-5">
        <h4 className="text-sm font-semibold text-slate-900 mb-4">Audit & Remark Timeline</h4>
        {remarks.length === 0 ? (
          <p className="text-sm text-slate-500">No updates recorded yet.</p>
        ) : (
          <ol className="space-y-4">
            {[...remarks].reverse().map((item, idx) => (
              <li
                key={item._id || `${item.createdAt}-${idx}`}
                className="flex items-start gap-3 pb-4 border-b border-slate-100 last:border-b-0 last:pb-0"
              >
                <div className="mt-1 w-2 h-2 rounded-full bg-[#0B1F3A] shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-900">{item.status}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.updatedByName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{item.updatedByRole}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {new Date(item.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-700 leading-relaxed">{item.text}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
