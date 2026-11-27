'use client';

import { useActionState } from 'react';
import { contactAction } from '@/actions/volunteer';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { PersistentForm } from './PersistentForm';

export function ContactForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(contactAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-4">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="الاسم" htmlFor="name" required error={state?.errors?.name}>
          <Input id="name" name="name" required />
        </Field>
        <Field label="البريد الإلكتروني" htmlFor="email" required error={state?.errors?.email}>
          <Input id="email" name="email" type="email" dir="ltr" required />
        </Field>
      </div>
      <Field label="الموضوع" htmlFor="subject" required error={state?.errors?.subject}>
        <Input id="subject" name="subject" required />
      </Field>
      <Field label="الرسالة" htmlFor="message" required error={state?.errors?.message}>
        <Textarea id="message" name="message" required maxLength={2000} />
      </Field>
      <div className="hidden" aria-hidden>
        <label htmlFor="website">website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <SubmitButton pendingLabel="جارٍ الإرسال…">إرسال الرسالة</SubmitButton>
    </PersistentForm>
  );
}
