'use client';

import { useFormValuePersistence } from '@/lib/hooks/use-form-value-persistence';

export function PersistentForm({
  action,
  className,
  children,
  state,
}: {
  action: (formData: FormData) => void;
  className?: string;
  children: React.ReactNode;
  state?: { ok: boolean } | null;
}) {
  const ref = useFormValuePersistence<HTMLFormElement>({ enabled: !state?.ok });
  return (
    <form ref={ref} action={action} className={className}>
      {children}
    </form>
  );
}
