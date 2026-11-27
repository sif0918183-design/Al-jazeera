import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'gold';

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-surface-muted text-ink-700 border-ink-100',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  warning: 'bg-amber-50 text-amber-900 border-amber-200',
  danger: 'bg-red-50 text-red-800 border-red-200',
  info: 'bg-primary-50 text-primary-700 border-primary-100',
  gold: 'bg-accent-50 text-accent-600 border-accent-200',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function statusTone(status: string): BadgeTone {
  switch (status) {
    case 'ACTIVE':
    case 'APPROVED':
      return 'success';
    case 'UNDER_REVIEW':
    case 'PENDING_EMAIL_VERIFICATION':
      return 'warning';
    case 'REJECTED':
    case 'SUSPENDED':
    case 'REVOKED':
      return 'danger';
    case 'EXPIRED':
    case 'CANCELLED':
      return 'neutral';
    default:
      return 'neutral';
  }
}
