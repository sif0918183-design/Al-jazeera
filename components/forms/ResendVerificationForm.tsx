'use client';

import { useActionState } from 'react';
import { resendVerificationAction } from '@/actions/auth';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Field, Input } from '@/components/ui/Field';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { PersistentForm } from './PersistentForm';

export function ResendVerificationForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(resendVerificationAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="mt-6 space-y-4">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}
      <Field label="البريد الإلكتروني" htmlFor="resend-email" error={state?.errors?.email}>
        <Input id="resend-email" name="email" type="email" dir="ltr" autoComplete="email" required />
      </Field>
      <SubmitButton className="w-full" pendingLabel="جارٍ الإرسال…">
        إرسال رابط التحقق مرة أخرى
      </SubmitButton>
    </PersistentForm>
  );
}
