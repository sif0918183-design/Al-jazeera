'use client';

import { useFormValuePersistence } from '@/lib/hooks/use-form-value-persistence';

export function PersistentForm({
  action,
  className,
  children,
  state,
  keepPassword = false,
}: {
  action: (formData: FormData) => void;
  className?: string;
  children: React.ReactNode;
  state?: { ok: boolean } | null;
  keepPassword?: boolean;
}) {
  const ref = useFormValuePersistence<HTMLFormElement>({ enabled: !state?.ok, keepPassword });
  return (
    <form ref={ref} action={action} className={className}>
      {children}
    </form>
  );
}
