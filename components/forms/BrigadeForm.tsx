'use client';

import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Lock, RotateCcw, Trash2 } from 'lucide-react';
import { submitBrigadeRegistrationAction } from '@/actions/brigade';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { Panel } from '@/components/ui/Surface';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { formatDate } from '@/lib/utils';
import { PersistentForm } from './PersistentForm';

const STORAGE_KEY = 'tahrir:brigade:last:v1';
const MAX_FIELD_LENGTH = 500;

const FIELD_KEYS = [
  'fullName',
  'gender',
  'maritalStatus',
  'birthDate',
  'birthPlace',
  'originCity',
  'currentCity',
  'currentResidence',
  'education',
  'major',
  'job',
  'training',
  'bloodType',
  'chronicDiseases',
  'phone',
  'whatsapp',
] as const;

type FieldKey = (typeof FIELD_KEYS)[number];
type StoredData = Partial<Record<FieldKey, string>>;

type StoredRegistration = {
  reference: string;
  createdAt: string;
  remaining: number;
  data: StoredData;
};

const FIELD_LABELS: Record<FieldKey, string> = {
  fullName: 'الاسم رباعي',
  gender: 'الجنس',
  maritalStatus: 'الحالة الاجتماعية',
  birthDate: 'تاريخ الميلاد',
  birthPlace: 'مكان الميلاد',
  originCity: 'المدينة الأصل',
  currentCity: 'المدينة الحالية',
  currentResidence: 'السكن الحالي',
  education: 'المؤهل الدراسي',
  major: 'التخصص',
  job: 'الوظيفة الحالية',
  training: 'التدريب',
  bloodType: 'فصيلة الدم',
  chronicDiseases: 'الأمراض المزمنة',
  phone: 'رقم الاتصال',
  whatsapp: 'رقم الواتساب',
};

function readStored(): StoredRegistration | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    const record = parsed as Record<string, unknown>;
    if (typeof record.reference !== 'string' || typeof record.createdAt !== 'string') return null;
    if (!record.data || typeof record.data !== 'object') return null;

    const data: StoredData = {};
    for (const key of FIELD_KEYS) {
      const value = (record.data as Record<string, unknown>)[key];
      if (typeof value === 'string') data[key] = value.slice(0, MAX_FIELD_LENGTH);
    }
    return {
      reference: record.reference.slice(0, 40),
      createdAt: record.createdAt,
      remaining: Number(record.remaining) || 0,
      data,
    };
  } catch {
    return null;
  }
}

function RadioGroup({
  label,
  name,
  options,
  selected,
  required,
  error,
}: {
  label: string;
  name: string;
  options: readonly string[];
  selected?: string;
  required?: boolean;
  error?: string;
}) {
  return (
    <div className="space-y-1.5">
      <p className="flex items-center gap-1 text-sm font-semibold text-ink-700">
        {label}
        {required ? (
          <span className="text-red-600" aria-hidden>
            *
          </span>
        ) : null}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <label
            key={option}
            className="border-ink-200 flex cursor-pointer items-center gap-2 rounded-xl border bg-surface-muted/30 px-3 py-2.5 text-sm text-ink-700 transition-colors has-[:checked]:border-primary-400 has-[:checked]:bg-primary-50 has-[:checked]:font-semibold has-[:checked]:text-primary-800"
          >
            <input
              type="radio"
              name={name}
              value={option}
              defaultChecked={selected === option}
              required={required}
              className="h-4 w-4 shrink-0 accent-primary-500"
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
      {error ? (
        <p className="text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="rounded-2xl border border-ink-100 bg-white p-5 shadow-soft sm:p-6">
      <legend className="px-2 font-heading text-lg font-bold text-ink">{title}</legend>
      {description ? <p className="-mt-1 mb-4 text-xs leading-6 text-ink-500">{description}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

export function BrigadeForm({
  initialRemaining,
  serviceReady,
}: {
  initialRemaining: number;
  serviceReady: boolean;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(submitBrigadeRegistrationAction, null);
  const submitted = useRef<StoredData>({});
  const [last, setLast] = useState<StoredRegistration | null>(null);
  const [remaining, setRemaining] = useState(initialRemaining);
  const [showForm, setShowForm] = useState(false);
  const [ready, setReady] = useState(false);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const stored = readStored();
    setLast(stored);
    setRemaining(initialRemaining);
    setShowForm(serviceReady && initialRemaining > 0 && !stored);
    setReady(true);
  }, [initialRemaining, serviceReady]);

  useEffect(() => {
    if (!state?.ok) return;
    const data = state.data as { reference?: unknown; createdAt?: unknown; remaining?: unknown } | undefined;
    if (typeof data?.reference !== 'string' || typeof data.createdAt !== 'string') return;

    const stored: StoredRegistration = {
      reference: data.reference,
      createdAt: data.createdAt,
      remaining: typeof data.remaining === 'number' ? data.remaining : 0,
      data: submitted.current,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch {
      // Storage can be full or disabled; the registration itself succeeded.
    }
    setLast(stored);
    setRemaining(stored.remaining);
    setShowForm(false);
  }, [state]);

  const action = (formData: FormData) => {
    const snapshot: StoredData = {};
    for (const key of FIELD_KEYS) {
      const value = formData.get(key);
      if (typeof value === 'string') snapshot[key] = value.slice(0, MAX_FIELD_LENGTH);
    }
    submitted.current = snapshot;
    formAction(formData);
  };

  const clearStored = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing to clear.
    }
    setLast(null);
    setShowForm(serviceReady && remaining > 0);
  };

  if (!ready) {
    return <Panel className="text-center text-sm text-ink-500">جارٍ تحميل الاستمارة…</Panel>;
  }

  return (
    <div className="space-y-5">
      {!serviceReady ? (
        <Alert tone="error" title="خدمة التسجيل غير متاحة حالياً">
          تعذّر تجهيز التخزين الآمن. يرجى المحاولة لاحقاً أو التواصل مع إدارة الموقع.
        </Alert>
      ) : null}

      {last && !showForm ? (
        <Panel className="overflow-hidden">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 className="text-xl">تم حفظ آخر تسجيل على هذا الجهاز</h2>
              <p className="mt-1 text-sm leading-7 text-ink-500">
                يمكنك مراجعة آخر بيانات أدخلتها، أو بدء تسجيل جديد. الرقم المرجعي:{' '}
                <span dir="ltr" className="font-mono font-semibold text-ink">
                  {last.reference}
                </span>
              </p>
            </div>
          </div>

          <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-surface-muted/50 p-3">
              <dt className="text-xs text-ink-500">الاسم رباعي</dt>
              <dd className="mt-1 font-semibold text-ink">{last.data.fullName || '—'}</dd>
            </div>
            <div className="rounded-xl bg-surface-muted/50 p-3">
              <dt className="text-xs text-ink-500">تاريخ التسجيل</dt>
              <dd className="mt-1 font-semibold text-ink">{formatDate(last.createdAt)}</dd>
            </div>
            <div className="rounded-xl bg-surface-muted/50 p-3">
              <dt className="text-xs text-ink-500">رقم الواتساب</dt>
              <dd className="mt-1 font-semibold text-ink" dir="ltr">
                {last.data.whatsapp || '—'}
              </dd>
            </div>
            <div className="rounded-xl bg-surface-muted/50 p-3">
              <dt className="text-xs text-ink-500">المدينة الحالية</dt>
              <dd className="mt-1 font-semibold text-ink">{last.data.currentCity || '—'}</dd>
            </div>
          </dl>

          <details className="mt-4 rounded-xl border border-ink-100 bg-white p-4">
            <summary className="cursor-pointer text-sm font-semibold text-ink-700">
              عرض آخر بيانات محفوظة
            </summary>
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              {FIELD_KEYS.map((key) =>
                last.data[key] ? (
                  <div key={key} className="flex justify-between gap-2 border-b border-ink-100 pb-1.5">
                    <dt className="text-ink-500">{FIELD_LABELS[key]}</dt>
                    <dd className="text-end font-medium text-ink">{last.data[key]}</dd>
                  </div>
                ) : null,
              )}
            </dl>
            <p className="mt-3 flex items-start gap-1.5 text-xs leading-6 text-ink-500">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              هذه النسخة محفوظة في هذا المتصفح فقط. لا تحفظها على جهاز مشترك، ويمكنك حذفها في أي وقت.
            </p>
          </details>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            {remaining > 0 ? (
              <Button type="button" onClick={() => setShowForm(true)} className="sm:flex-1">
                <RotateCcw className="h-4 w-4" aria-hidden />
                تسجيل مرة ثانية
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={clearStored} className="sm:flex-1">
              <Trash2 className="h-4 w-4" aria-hidden />
              حذف النسخة المحفوظة
            </Button>
          </div>

          {remaining <= 0 ? (
            <Alert tone="warning" className="mt-4">
              بلغت الحد الأقصى (5 تسجيلات) لهذا الجهاز. لا يمكن إرسال استمارة جديدة من هذا المتصفح.
            </Alert>
          ) : (
            <p className="mt-3 text-xs text-ink-500">متبقٍ لك {remaining} من أصل 5 تسجيلات على هذا الجهاز.</p>
          )}
        </Panel>
      ) : null}

      {showForm && serviceReady && remaining > 0 ? (
        <Panel>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl">استمارة التسجيل</h2>
              <p className="mt-1 text-sm leading-7 text-ink-500">
                جميع الحقول المعلّمة بـ <span className="font-bold text-red-600">*</span> مطلوبة. البيانات تُحفظ
                مشفّرة ولا تظهر لأي زائر آخر.
              </p>
            </div>
            <span className="rounded-full bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-700">
              متبقٍ {remaining} من 5
            </span>
          </div>

          <PersistentForm action={action} state={state} className="mt-6 space-y-5">
            {state && !state.ok && state.message ? <Alert tone="error">{state.message}</Alert> : null}

            <Section title="البيانات الشخصية">
              <Field
                label="الاسم رباعي"
                htmlFor="fullName"
                required
                error={state?.errors?.fullName}
                className="sm:col-span-2"
              >
                <Input
                  id="fullName"
                  name="fullName"
                  defaultValue={last?.data.fullName}
                  placeholder="الاسم الأول والأب والجد والعائلة"
                  autoComplete="name"
                  maxLength={120}
                  required
                />
              </Field>

              <RadioGroup
                label="الجنس"
                name="gender"
                options={['ذكر', 'أنثى']}
                selected={last?.data.gender}
                required
                error={state?.errors?.gender?.[0]}
              />
              <RadioGroup
                label="الحالة الاجتماعية"
                name="maritalStatus"
                options={['أعزب', 'متزوج', 'أرمل', 'مطلق']}
                selected={last?.data.maritalStatus}
                required
                error={state?.errors?.maritalStatus?.[0]}
              />

              <Field label="تاريخ الميلاد" htmlFor="birthDate" required error={state?.errors?.birthDate}>
                <Input
                  id="birthDate"
                  name="birthDate"
                  type="date"
                  dir="ltr"
                  defaultValue={last?.data.birthDate}
                  max={new Date().toISOString().slice(0, 10)}
                  required
                />
              </Field>

              <Field label="مكان الميلاد" htmlFor="birthPlace" required error={state?.errors?.birthPlace}>
                <Input
                  id="birthPlace"
                  name="birthPlace"
                  defaultValue={last?.data.birthPlace}
                  placeholder="المدينة / المحافظة"
                  maxLength={120}
                  required
                />
              </Field>
            </Section>

            <Section title="الإقامة" description="معلومات المدينة والسكن الحالي لأغراض التنظيم فقط.">
              <Field label="المدينة الأصل" htmlFor="originCity" required error={state?.errors?.originCity}>
                <Input
                  id="originCity"
                  name="originCity"
                  defaultValue={last?.data.originCity}
                  placeholder="مدينة الأصل"
                  maxLength={120}
                  required
                />
              </Field>
              <Field
                label="المدينة الحالية"
                htmlFor="currentCity"
                required
                error={state?.errors?.currentCity}
              >
                <Input
                  id="currentCity"
                  name="currentCity"
                  defaultValue={last?.data.currentCity}
                  placeholder="مدينة الإقامة الحالية"
                  maxLength={120}
                  required
                />
              </Field>
              <Field
                label="السكن الحالي"
                htmlFor="currentResidence"
                required
                error={state?.errors?.currentResidence}
                className="sm:col-span-2"
              >
                <Input
                  id="currentResidence"
                  name="currentResidence"
                  defaultValue={last?.data.currentResidence}
                  placeholder="الحي / الشارع / رقم المنزل"
                  maxLength={200}
                  required
                />
              </Field>
            </Section>

            <Section title="التعليم والعمل">
              <Field label="المؤهل الدراسي" htmlFor="education" required error={state?.errors?.education}>
                <Input
                  id="education"
                  name="education"
                  defaultValue={last?.data.education}
                  placeholder="مثال: بكالوريوس / ثانوية عامة"
                  maxLength={120}
                  required
                />
              </Field>
              <Field label="التخصص" htmlFor="major" error={state?.errors?.major} hint="اختياري">
                <Input
                  id="major"
                  name="major"
                  defaultValue={last?.data.major}
                  placeholder="التخصص"
                  maxLength={120}
                />
              </Field>
              <Field label="الوظيفة الحالية" htmlFor="job" required error={state?.errors?.job}>
                <Input
                  id="job"
                  name="job"
                  defaultValue={last?.data.job}
                  placeholder="الوظيفة الحالية"
                  maxLength={120}
                  required
                />
              </Field>
              <RadioGroup
                label="التدريب"
                name="training"
                options={['جيد', 'متوسط', 'غير متدرب']}
                selected={last?.data.training}
                required
                error={state?.errors?.training?.[0]}
              />
            </Section>

            <Section title="المعلومات الصحية" description="تُستخدم لأغراض التنظيم والطوارئ فقط.">
              <Field label="فصيلة الدم" htmlFor="bloodType" required error={state?.errors?.bloodType}>
                <Select id="bloodType" name="bloodType" defaultValue={last?.data.bloodType ?? ''} required>
                  <option value="">اختر فصيلة الدم</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label="الأمراض المزمنة"
                htmlFor="chronicDiseases"
                error={state?.errors?.chronicDiseases}
                hint="اكتب «لا يوجد» إن لم توجد"
                className="sm:col-span-2"
              >
                <Textarea
                  id="chronicDiseases"
                  name="chronicDiseases"
                  defaultValue={last?.data.chronicDiseases}
                  rows={2}
                  maxLength={500}
                  placeholder="اكتب «لا يوجد» إن لم توجد"
                />
              </Field>
            </Section>

            <Section title="التواصل">
              <Field label="رقم الاتصال" htmlFor="phone" error={state?.errors?.phone} hint="اختياري">
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  dir="ltr"
                  inputMode="tel"
                  defaultValue={last?.data.phone}
                  placeholder="+249912345678"
                  maxLength={20}
                />
              </Field>
              <Field label="رقم الواتساب" htmlFor="whatsapp" required error={state?.errors?.whatsapp}>
                <Input
                  id="whatsapp"
                  name="whatsapp"
                  type="tel"
                  dir="ltr"
                  inputMode="tel"
                  defaultValue={last?.data.whatsapp}
                  placeholder="+249912345678"
                  maxLength={20}
                  required
                />
              </Field>
            </Section>

            <div className="rounded-2xl border border-ink-100 bg-surface-muted/40 p-4">
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-7 text-ink-700">
                <input
                  type="checkbox"
                  name="consent"
                  required
                  className="mt-1.5 h-4 w-4 shrink-0 rounded border-ink-300 accent-primary-500"
                />
                <span>
                  أوافق على حفظ بياناتي ومعالجتها لأغراض التنظيم والتواصل فقط، وأقرّ بأنها سرية. اطّلع على{' '}
                  <Link href="/privacy" className="font-semibold text-primary-700 underline">
                    سياسة الخصوصية
                  </Link>
                  .
                </span>
              </label>
              {state?.errors?.consent?.[0] ? (
                <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                  {state.errors.consent[0]}
                </p>
              ) : null}
            </div>

            <div className="sr-only" aria-hidden>
              <label htmlFor="website">الموقع</label>
              <input id="website" name="website" tabIndex={-1} autoComplete="off" />
            </div>

            <SubmitButton pendingLabel="جارٍ إرسال الاستمارة…" disabled={!serviceReady || remaining <= 0}>
              إرسال الاستمارة
            </SubmitButton>
            <p className="text-center text-xs leading-6 text-ink-500">
              لا تحتاج هذه الاستمارة إلى تسجيل دخول. تُشفّر البيانات قبل حفظها في قاعدة البيانات.
            </p>
          </PersistentForm>
        </Panel>
      ) : null}

      {showForm && remaining <= 0 ? (
        <Alert tone="warning">
          بلغت الحد الأقصى (5 تسجيلات) لهذا الجهاز. لا يمكن إرسال استمارة جديدة من هذا المتصفح.
        </Alert>
      ) : null}

      {!last && !showForm && remaining <= 0 ? (
        <Alert tone="warning">
          بلغت الحد الأقصى (5 تسجيلات) لهذا الجهاز. لا يمكن إرسال استمارة جديدة من هذا المتصفح.
        </Alert>
      ) : null}
    </div>
  );
}
