'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { KeyRound } from 'lucide-react';
import { loginAction, requestPasswordResetAction, resetPasswordAction } from '@/actions/auth';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Field, Input } from '@/components/ui/Field';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { ui } from '@/lib/i18n/ar';
import { PersistentForm } from './PersistentForm';

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(loginAction, null);
  const needsTwoFactor = Boolean(state && !state.ok && state.requiresTwoFactor);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-5" keepPassword>
      {state && !state.ok && state.message ? (
        <Alert tone={state.secondFactorPrompt ? 'info' : 'error'}>{state.message}</Alert>
      ) : null}
      {next ? <input type="hidden" name="next" value={next} /> : null}

      <Field label={ui.auth.email} htmlFor="email" required error={state?.errors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          dir="ltr"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="name@example.com"
          required
        />
      </Field>
      <Field label={ui.auth.password} htmlFor="password" required error={state?.errors?.password}>
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </Field>

      {needsTwoFactor ? (
        <div className="rounded-xl border border-primary-100 bg-primary-50/70 p-4">
          <Field label={ui.auth.twoFactor} htmlFor="token" hint={ui.auth.twoFactorHint} error={state?.errors?.token}>
            <Input
              id="token"
              name="token"
              inputMode="numeric"
              dir="ltr"
              maxLength={6}
              placeholder="000000"
              autoComplete="one-time-code"
              autoFocus
              className="text-center text-lg font-bold tracking-[0.4em]"
              required
            />
          </Field>
        </div>
      ) : null}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/forgot-password"
          className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-primary-600 hover:text-primary-700 sm:justify-start"
        >
          <KeyRound className="h-4 w-4" aria-hidden />
          {ui.auth.forgot}
        </Link>
        <SubmitButton className="w-full sm:w-auto" pendingLabel="جارٍ الدخول…">
          {ui.common.login}
        </SubmitButton>
      </div>

      <p className="text-center text-sm text-ink-500">
        {ui.auth.noAccount}{' '}
        <Link href="/register" className="font-semibold text-primary-600 hover:text-primary-700">
          {ui.common.register}
        </Link>
      </p>
    </PersistentForm>
  );
}

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(requestPasswordResetAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-5">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}
      <Field label={ui.auth.email} htmlFor="email" required error={state?.errors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          dir="ltr"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
        />
      </Field>
      <SubmitButton className="w-full" pendingLabel="جارٍ الإرسال…">
        إرسال رابط الاستعادة
      </SubmitButton>
      <p className="text-center text-sm text-ink-500">
        <Link href="/login" className="font-semibold text-primary-600 hover:text-primary-700">
          العودة لتسجيل الدخول
        </Link>
      </p>
    </PersistentForm>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(resetPasswordAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-5">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}
      <input type="hidden" name="token" value={token} />
      <Field label={ui.auth.newPassword} htmlFor="password" required error={state?.errors?.password}>
        <PasswordInput id="password" name="password" autoComplete="new-password" required />
      </Field>
      <Field label={ui.auth.confirmPassword} htmlFor="confirmPassword" required error={state?.errors?.confirmPassword}>
        <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" required />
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
    </PersistentForm>
  );
}
