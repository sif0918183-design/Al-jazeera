import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

const control =
  'block w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-base text-ink placeholder:text-ink-300 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100 disabled:bg-surface-muted md:text-sm';

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string | string[];
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const message = Array.isArray(error) ? error[0] : error;
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={htmlFor} className="flex items-center gap-1 text-sm font-semibold text-ink-700">
        {label}
        {required ? (
          <span className="text-red-600" aria-hidden>
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint && !message ? <p className="text-xs text-ink-500">{hint}</p> : null}
      {message ? (
        <p className="text-xs font-medium text-red-700" role="alert">
          {message}
        </p>
      ) : null}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(control, className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn(control, 'min-h-28', className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <select className={cn(control, 'pe-8', className)} {...props}>
      {children}
    </select>
  );
}

export function Checkbox({
  label,
  className,
  ...props
}: ComponentProps<'input'> & { label: ReactNode }) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3 rounded-xl bg-surface-muted/50 p-3 text-sm', className)}>
      <input
        type="checkbox"
        className="mt-1 h-4 w-4 rounded border-ink-300 text-primary-500 focus:ring-primary-300"
        {...props}
      />
      <span className="leading-relaxed text-ink-700">{label}</span>
    </label>
  );
}
