import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-2xl border border-ink-100 bg-white p-5 shadow-soft sm:p-6', className)}>
      {children}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = 'start',
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  align?: 'start' | 'center';
}) {
  return (
    <div
      className={cn(
        'mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between',
        align === 'center' && 'sm:flex-col sm:items-center sm:text-center',
      )}
    >
      <div className={cn('max-w-2xl', align === 'center' && 'mx-auto')}>
        {eyebrow ? <p className="mb-2 text-sm font-semibold text-accent-500">{eyebrow}</p> : null}
        <h2 className="text-2xl sm:text-3xl">{title}</h2>
        {description ? <p className="mt-3 text-ink-500">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-ink-200 bg-surface-muted/40 px-6 py-14 text-center">
      <p className="font-heading text-lg font-bold text-ink">{title}</p>
      {description ? <p className="mx-auto mt-2 max-w-md text-sm text-ink-500">{description}</p> : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
