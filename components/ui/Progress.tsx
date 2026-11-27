import { Check, Clock, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { MembershipProgress, ProgressStepState } from '@/server/services/membership';

const stateStyles: Record<ProgressStepState, { dot: string; text: string; icon: typeof Check }> = {
  done: { dot: 'bg-primary-500 text-white border-primary-500', text: 'text-primary-700', icon: Check },
  pending: { dot: 'bg-white text-ink-300 border-ink-200', text: 'text-ink-500', icon: Clock },
  underReview: { dot: 'bg-accent-100 text-accent-600 border-accent-300', text: 'text-accent-600', icon: Clock },
  rejected: { dot: 'bg-red-50 text-red-700 border-red-200', text: 'text-red-700', icon: X },
  notRequired: { dot: 'bg-surface-muted text-ink-300 border-ink-100', text: 'text-ink-300', icon: Check },
};

const stateLabels: Record<ProgressStepState, string> = {
  done: 'مكتمل',
  pending: 'بانتظار الإجراء',
  underReview: 'بانتظار المراجعة',
  rejected: 'مرفوض',
  notRequired: 'غير مطلوب',
};

export function MembershipProgressBar({ progress }: { progress: MembershipProgress }) {
  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-soft">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-ink-500">تقدّم العضوية</p>
          <p className="font-heading text-lg font-bold text-ink">{progress.overall}</p>
        </div>
        <span className="rounded-full bg-primary-50 px-3 py-1 text-sm font-bold text-primary-700">
          {progress.percent}%
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-gradient-to-l from-primary-400 to-accent-400" style={{ width: `${progress.percent}%` }} />
      </div>

      <ol className="mt-5 grid gap-3 sm:grid-cols-2">
        {progress.steps.map((step) => {
          const style = stateStyles[step.state];
          const Icon = style.icon;
          return (
            <li key={step.key} className="flex items-center gap-3 rounded-xl border border-ink-100 bg-surface/60 px-3 py-2.5">
              <span className={cn('flex h-7 w-7 items-center justify-center rounded-full border', style.dot)}>
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{step.label}</p>
                <p className={cn('text-xs', style.text)}>{stateLabels[step.state]}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
