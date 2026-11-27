'use client';

import Image from 'next/image';
import { useActionState } from 'react';
import { enableTwoFactorAction } from '@/actions/auth';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Field, Input } from '@/components/ui/Field';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { PersistentForm } from './PersistentForm';

export function TwoFactorForm({ secret, qrCode }: { secret: string; qrCode: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(enableTwoFactorAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-4">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}
      <input type="hidden" name="secret" value={secret} />

      <div className="flex flex-col items-center gap-3 rounded-2xl border border-ink-100 bg-white p-5 sm:flex-row sm:items-start">
        <Image src={qrCode} alt="رمز QR لتطبيق المصادقة" width={160} height={160} className="h-40 w-40" unoptimized />
        <div className="text-sm leading-7 text-ink-500">
          <p className="font-semibold text-ink">1. امسح الرمز بتطبيق مصادقة (Google Authenticator أو ما يعادله).</p>
          <p className="mt-2">
            2. أو أدخل المفتاح يدوياً:{' '}
            <code dir="ltr" className="rounded bg-surface-muted px-2 py-1 font-mono text-xs">
              {secret}
            </code>
          </p>
          <p className="mt-2">3. أدخل الرمز المكوّن من 6 أرقام لتأكيد التفعيل.</p>
        </div>
      </div>

      <Field label="رمز التحقق" htmlFor="code" required>
        <Input id="code" name="code" inputMode="numeric" dir="ltr" maxLength={6} placeholder="000000" required />
      </Field>

      <SubmitButton pendingLabel="جارٍ التفعيل…">تفعيل المصادقة الثنائية</SubmitButton>
    </PersistentForm>
  );
}
