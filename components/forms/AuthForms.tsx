'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { loginAction, requestPasswordResetAction, resetPasswordAction } from '@/actions/auth';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Field, Input } from '@/components/ui/Field';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { ui } from '@/lib/i18n/ar';

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(loginAction, null);
  const [showTwoFactor, setShowTwoFactor] = useState(false);

  return (
    <form action={formAction} className="space-y-5">
      {state && !state.ok && state.message ? <Alert tone="error">{state.message}</Alert> : null}
      {next ? <input type="hidden" name="next" value={next} /> : null}

      <Field label={ui.auth.email} htmlFor="email" required error={state?.errors?.email}>
        <Input id="email" name="email" type="email" dir="ltr" autoComplete="email" placeholder="name@example.com" required />
      </Field>
      <Field label={ui.auth.password} htmlFor="password" required error={state?.errors?.password}>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>

      {showTwoFactor ? (
        <Field label={ui.auth.twoFactor} htmlFor="token" hint={ui.auth.twoFactorHint} error={state?.errors?.token}>
          <Input id="token" name="token" inputMode="numeric" dir="ltr" maxLength={6} placeholder="000000" autoComplete="one-time-code" />
        </Field>
      ) : (
        <button
          type="button"
          onClick={() => setShowTwoFactor(true)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 hover:text-primary-600"
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
          لدي رمز تحقق ثنائي
        </button>
      )}

      <div className="flex items-center justify-between gap-3">
        <Link href="/forgot-password" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600 hover:text-primary-700">
          <KeyRound className="h-4 w-4" aria-hidden />
          {ui.auth.forgot}
        </Link>
        <SubmitButton pendingLabel="جارٍ الدخول…">{ui.common.login}</SubmitButton>
      </div>

      <p className="text-center text-sm text-ink-500">
        {ui.auth.noAccount}{' '}
        <Link href="/register" className="font-semibold text-primary-600 hover:text-primary-700">
          {ui.common.register}
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(requestPasswordResetAction, null);

  return (
    <form action={formAction} className="space-y-5">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}
      <Field label={ui.auth.email} htmlFor="email" required error={state?.errors?.email}>
        <Input id="email" name="email" type="email" dir="ltr" autoComplete="email" required />
      </Field>
      <SubmitButton className="w-full" pendingLabel="جارٍ الإرسال…">
        إرسال رابط الاستعادة
      </SubmitButton>
      <p className="text-center text-sm text-ink-500">
        <Link href="/login" className="font-semibold text-primary-600 hover:text-primary-700">
          العودة لتسجيل الدخول
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(resetPasswordAction, null);

  return (
    <form action={formAction} className="space-y-5">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}
      <input type="hidden" name="token" value={token} />
      <Field label={ui.auth.newPassword} htmlFor="password" required error={state?.errors?.password}>
        <Input id="password" name="password" type="password" autoComplete="new-password" required />
      </Field>
      <Field label={ui.auth.confirmPassword} htmlFor="confirmPassword" required error={state?.errors?.confirmPassword}>
        <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required />
      </Field>
      <SubmitButton className="w-full" pendingLabel="جارٍ الحفظ…">
        تعيين كلمة المرور
      </SubmitButton>
      {state?.ok ? (
        <p className="text-center text-sm text-ink-500">
          <Link href="/login" className="font-semibold text-primary-600 hover:text-primary-700">
            تسجيل الدخول
          </Link>
        </p>
      ) : null}
    </form>
  );
}
