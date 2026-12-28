'use client';

import { useActionState } from 'react';
import { disableTwoFactorAction } from '@/actions/auth';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Field, Input } from '@/components/ui/Field';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { PersistentForm } from './PersistentForm';

export function DisableTwoFactorForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(disableTwoFactorAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-4">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}
      <Field label="كلمة المرور الحالية" htmlFor="current-password" required>
        <Input id="current-password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <Field label="رمز المصادقة الحالي" htmlFor="current-totp" required hint="أدخل الرمز المكوّن من 6 أرقام من تطبيق المصادقة.">
        <Input id="current-totp" name="code" inputMode="numeric" dir="ltr" maxLength={6} pattern="[0-9]{6}" required />
      </Field>
      <SubmitButton pendingLabel="جارٍ التحقق…">تأكيد تعطيل المصادقة الثنائية</SubmitButton>
    </PersistentForm>
  );
}
