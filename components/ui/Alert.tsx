import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

const tones = {
  success: { wrap: 'border-emerald-200 bg-emerald-50 text-emerald-900', icon: CheckCircle2 },
  error: { wrap: 'border-red-200 bg-red-50 text-red-900', icon: AlertCircle },
  info: { wrap: 'border-primary-100 bg-primary-50 text-primary-800', icon: Info },
  warning: { wrap: 'border-amber-200 bg-amber-50 text-amber-900', icon: AlertCircle },
} as const;

export function Alert({
  tone = 'info',
  title,
  children,
  className,
}: {
  tone?: keyof typeof tones;
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  const config = tones[tone];
  const Icon = config.icon;
  return (
    <div className={cn('flex items-start gap-3 rounded-xl border px-4 py-3 text-sm', config.wrap, className)} role="alert">
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div>
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={cn(title && 'mt-1', 'leading-relaxed')}>{children}</div> : null}
      </div>
    </div>
  );
}
