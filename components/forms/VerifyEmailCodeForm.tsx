'use client';

import { useActionState } from 'react';
import { verifyEmailCodeAction } from '@/actions/auth';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Field, Input } from '@/components/ui/Field';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { PersistentForm } from './PersistentForm';

export function VerifyEmailCodeForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(verifyEmailCodeAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="mt-6 space-y-4">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}
      <Field label="البريد الإلكتروني" htmlFor="verify-code-email">
        <Input id="verify-code-email" name="email" type="email" dir="ltr" autoComplete="email" required />
      </Field>
      <Field label="رمز التحقق (6 أرقام)" htmlFor="verify-code" hint="صلاحية الرمز 10 دقائق ويستخدم مرة واحدة.">
        <Input
          id="verify-code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          minLength={6}
          maxLength={6}
          dir="ltr"
          className="text-center text-xl font-bold tracking-[0.5em]"
          required
        />
      </Field>
      <SubmitButton className="w-full" pendingLabel="جارٍ التحقق…">تأكيد الرمز وتفعيل الحساب</SubmitButton>
    </PersistentForm>
  );
}
