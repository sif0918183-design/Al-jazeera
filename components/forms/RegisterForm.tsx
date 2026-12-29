'use client';

import Link from 'next/link';
import { useActionState, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { registerAction } from '@/actions/auth';
import type { ActionState } from '@/actions/types';
import { Field, Input, Checkbox } from '@/components/ui/Field';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { Alert } from '@/components/ui/Alert';
import { ui } from '@/lib/i18n/ar';
import { cn } from '@/lib/utils';
import { PersistentForm } from './PersistentForm';

type FormValues = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  nationality: string;
  birthDate: string;
  currentState: string;
  originState: string;
  profession: string;
};

const interests = ['الشأن السياسي', 'العمل التنظيمي', 'الإعلام', 'التطوع', 'الطلاب والشباب', 'المرأة', 'التنمية المحلية'];

const steps = ['بيانات الحساب', 'بيانات إضافية', 'التأكيد'];

export function RegisterForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(registerAction, null);
  const [step, setStep] = useState(0);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const {
    register,
    trigger,
    getValues,
    watch,
    formState: { errors },
  } = useForm<FormValues>({ mode: 'onTouched' });
  const values = watch();

  useEffect(() => {
    if (!state || state.ok) return;
    const keys = Object.keys(state.errors ?? {});
    const accountFields = ['fullName', 'email', 'phone', 'password', 'confirmPassword'];
    const profileFields = ['nationality', 'birthDate', 'currentState', 'originState', 'profession'];
    if (keys.some((key) => accountFields.includes(key))) setStep(0);
    else if (keys.some((key) => profileFields.includes(key))) setStep(1);
    else if (keys.some((key) => ['interests', 'consent'].includes(key))) setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [state]);

  const next = async () => {
    const fields =
      step === 0
        ? (['fullName', 'email', 'phone', 'password', 'confirmPassword'] as const)
        : (['nationality', 'birthDate', 'currentState', 'originState', 'profession'] as const);
    const valid = await trigger(fields);
    if (valid) setStep((value) => value + 1);
  };

  const fieldError = (name: keyof FormValues) =>
    errors[name]?.message ?? state?.errors?.[name]?.[0];

  return (
    <PersistentForm action={formAction} state={state} className="space-y-6">
      <ol className="flex items-center gap-2 text-xs font-semibold">
        {steps.map((label, index) => (
          <li
            key={label}
            className="flex flex-1 items-center gap-2"
            aria-current={index === step ? 'step' : undefined}
          >
            <span
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border',
                index < step
                  ? 'border-primary-500 bg-primary-500 text-white'
                  : index === step
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-ink-200 bg-white text-ink-300',
              )}
            >
              {index < step ? <Check className="h-4 w-4" aria-hidden /> : index + 1}
            </span>
            <span className={cn('hidden sm:inline', index === step ? 'text-ink' : 'text-ink-500')}>{label}</span>
          </li>
        ))}
      </ol>
      <p className="-mt-3 text-center text-xs font-semibold text-ink-700 sm:hidden">
        الخطوة {step + 1} من {steps.length}: {steps[step]}
      </p>

      {state && !state.ok && state.message ? <Alert tone="error">{state.message}</Alert> : null}

      <div className={step === 0 ? 'space-y-4' : 'hidden'}>
        <Field label={ui.auth.fullName} htmlFor="fullName" required error={fieldError('fullName')}>
          <Input
            id="fullName"
            autoComplete="name"
            placeholder="الاسم الرباعي"
            {...register('fullName', { required: 'الاسم الكامل مطلوب', minLength: { value: 3, message: 'الاسم قصير جداً' } })}
          />
        </Field>
        <Field label={ui.auth.email} htmlFor="email" required error={fieldError('email')}>
          <Input
            id="email"
            type="email"
            dir="ltr"
            autoComplete="email"
            placeholder="name@example.com"
            {...register('email', {
              required: 'البريد الإلكتروني مطلوب',
              pattern: { value: /^[^@\s]+@[^@\s]+\.[^@\s]+$/, message: 'صيغة البريد غير صحيحة' },
            })}
          />
        </Field>
        <Field label={ui.auth.phone} htmlFor="phone" required hint={ui.auth.phoneHint} error={fieldError('phone')}>
          <Input
            id="phone"
            type="tel"
            dir="ltr"
            autoComplete="tel"
            placeholder="+249912345678"
            {...register('phone', { required: 'رقم الهاتف مطلوب', minLength: { value: 9, message: 'رقم غير صحيح' } })}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={ui.auth.password} htmlFor="password" required error={fieldError('password')}>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              {...register('password', {
                required: 'كلمة المرور مطلوبة',
                minLength: { value: 10, message: '10 أحرف على الأقل' },
                validate: (value) => /\d/.test(value) || 'يجب أن تحتوي على رقم',
              })}
            />
          </Field>
          <Field label={ui.auth.confirmPassword} htmlFor="confirmPassword" required error={fieldError('confirmPassword')}>
            <PasswordInput
              id="confirmPassword"
              autoComplete="new-password"
              {...register('confirmPassword', {
                required: 'تأكيد كلمة المرور مطلوب',
                validate: (value) => value === getValues('password') || 'كلمتا المرور غير متطابقتين',
              })}
            />
          </Field>
        </div>
      </div>

      <div className={step === 1 ? 'space-y-4' : 'hidden'}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={ui.auth.nationality} htmlFor="nationality" required error={fieldError('nationality')}>
            <Input id="nationality" defaultValue="سوداني" {...register('nationality', { required: 'الجنسية مطلوبة' })} />
          </Field>
          <Field label={ui.auth.birthDate} htmlFor="birthDate" required error={fieldError('birthDate')}>
            <Input id="birthDate" type="date" max={new Date().toISOString().slice(0, 10)} {...register('birthDate', { required: 'تاريخ الميلاد مطلوب' })} />
          </Field>
          <Field label={ui.auth.currentState} htmlFor="currentState" required error={fieldError('currentState')}>
            <Input id="currentState" placeholder="ولاية الإقامة" {...register('currentState', { required: 'مطلوب' })} />
          </Field>
          <Field label={ui.auth.originState} htmlFor="originState" required error={fieldError('originState')}>
            <Input id="originState" placeholder="الولاية الأصلية" {...register('originState', { required: 'مطلوب' })} />
          </Field>
        </div>
        <Field label={ui.auth.profession} htmlFor="profession" required error={fieldError('profession')}>
          <Input id="profession" placeholder="المهنة أو مجال العمل" {...register('profession', { required: 'المهنة مطلوبة' })} />
        </Field>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink-700">{ui.auth.interests}</legend>
          <div className="flex flex-wrap gap-2">
            {interests.map((interest) => {
              const active = selectedInterests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() =>
                    setSelectedInterests((current) =>
                      current.includes(interest) ? current.filter((item) => item !== interest) : [...current, interest],
                    )
                  }
                  aria-pressed={active}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                    active
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-ink-200 bg-white text-ink-500 hover:border-primary-300',
                  )}
                >
                  {interest}
                </button>
              );
            })}
          </div>
          {selectedInterests.map((interest) => (
            <input key={interest} type="hidden" name="interests" value={interest} />
          ))}
        </fieldset>
      </div>

      <div className={step === 2 ? 'space-y-4' : 'hidden'}>
        <div className="rounded-xl border border-ink-100 bg-surface-muted/50 p-4 text-sm">
          <p className="font-semibold text-ink">مراجعة سريعة</p>
          <dl className="mt-3 grid gap-2 text-ink-500 sm:grid-cols-2">
            <div>
              <dt className="text-xs">الاسم</dt>
              <dd className="font-semibold text-ink">{values.fullName}</dd>
            </div>
            <div>
              <dt className="text-xs">البريد</dt>
              <dd dir="ltr" className="text-start font-semibold text-ink">
                {values.email}
              </dd>
            </div>
            <div>
              <dt className="text-xs">الهاتف</dt>
              <dd dir="ltr" className="text-start font-semibold text-ink">
                {values.phone}
              </dd>
            </div>
            <div>
              <dt className="text-xs">الولاية</dt>
              <dd className="font-semibold text-ink">{values.currentState}</dd>
            </div>
          </dl>
        </div>

        <Checkbox
          name="consent"
          label={
            <span>
              {ui.auth.consent} —{' '}
              <Link href="/privacy" className="font-semibold text-primary-600 underline" target="_blank">
                سياسة الخصوصية
              </Link>{' '}
              و{' '}
              <Link href="/terms" className="font-semibold text-primary-600 underline" target="_blank">
                الشروط
              </Link>
            </span>
          }
        />
        {state?.errors?.consent ? <p className="text-xs font-medium text-red-700">{state.errors.consent[0]}</p> : null}
        <p className="text-xs leading-6 text-ink-500">
          العضوية الأساسية مجانية وتُفعّل بعد تأكيد البريد. لا تمنح العضوية المدفوعة أي صلاحيات سياسية.
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-ink-100 pt-5">
        <button
          type="button"
          onClick={() => setStep((value) => Math.max(0, value - 1))}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-ink-500 hover:bg-surface-muted',
            step === 0 && 'invisible',
          )}
        >
          <ArrowRight className="h-4 w-4" aria-hidden />
          السابق
        </button>

        {step < 2 ? (
          <button
            type="button"
            onClick={next}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary-500 px-6 font-heading text-sm font-bold text-white hover:bg-primary-600"
          >
            التالي
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </button>
        ) : (
          <SubmitButton pendingLabel="جارٍ إنشاء الحساب…">إنشاء الحساب</SubmitButton>
        )}
      </div>

      <p className="text-center text-sm text-ink-500">
        {ui.auth.hasAccount}{' '}
        <Link href="/login" className="font-semibold text-primary-600 hover:text-primary-700">
          {ui.common.login}
        </Link>
      </p>
    </PersistentForm>
  );
}
