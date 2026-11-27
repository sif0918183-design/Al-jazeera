'use client';

import { useActionState } from 'react';
import { submitIdentityAction } from '@/actions/identity';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Checkbox, Field, Input, Select } from '@/components/ui/Field';
import { FileInput } from '@/components/ui/FileInput';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { PersistentForm } from './PersistentForm';

export function IdentityForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(submitIdentityAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-4">
      {state && !state.ok && state.message ? <Alert tone="error">{state.message}</Alert> : null}

      <Field label="نوع إثبات الشخصية" htmlFor="idType" required error={state?.errors?.idType}>
        <Select id="idType" name="idType" defaultValue="NATIONAL_ID" required>
          <option value="NATIONAL_ID">هوية وطنية</option>
          <option value="PASSPORT">جواز سفر</option>
          <option value="DRIVING_LICENSE">رخصة قيادة</option>
          <option value="OTHER">أخرى</option>
        </Select>
      </Field>

      <Field label="الاسم كما في الهوية" htmlFor="fullNameOnId" required error={state?.errors?.fullNameOnId}>
        <Input id="fullNameOnId" name="fullNameOnId" required />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="صورة شخصية" htmlFor="photo" required hint="صورة واضحة للوجه، بحد أقصى 5MB" error={state?.errors?.photo}>
          <FileInput id="photo" name="photo" accept="image/jpeg,image/png,image/webp" required />
        </Field>
        <Field
          label="صورة إثبات الشخصية"
          htmlFor="idDocument"
          required
          hint="JPG، PNG، WebP أو PDF — بحد أقصى 5MB"
          error={state?.errors?.idDocument}
        >
          <FileInput id="idDocument" name="idDocument" accept="image/jpeg,image/png,image/webp,application/pdf" required />
        </Field>
      </div>

      <Checkbox
        name="consent"
        label="أوافق على معالجة صورتي وإثبات شخصيتي لغرض التحقق من الهوية وإصدار البطاقة فقط، وأعلم أنه لا يُخزَّن رقم الهوية الوطنية."
      />
      {state?.errors?.consent ? <p className="text-xs font-medium text-red-700">{state.errors.consent[0]}</p> : null}

      <SubmitButton className="w-full" pendingLabel="جارٍ رفع الملفات…">
        إرسال للمراجعة
      </SubmitButton>
      <p className="text-xs leading-6 text-ink-500">
        تُزال بيانات EXIF (بما فيها الموقع الجغرافي) من الصور قبل التخزين، وتُشفَّر الملفات، ولا تُعرض في أي صفحة عامة.
      </p>
    </PersistentForm>
  );
}
