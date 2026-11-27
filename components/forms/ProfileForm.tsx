'use client';

import { useActionState } from 'react';
import { updateProfileAction } from '@/actions/membership';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Field, Input } from '@/components/ui/Field';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { PersistentForm } from './PersistentForm';

export function ProfileForm({
  member,
}: {
  member: { fullName: string; phone: string; profession: string; currentState: string; interests: string[] };
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(updateProfileAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-4">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}

      <Field label="الاسم الكامل" htmlFor="fullName" required error={state?.errors?.fullName}>
        <Input id="fullName" name="fullName" defaultValue={member.fullName} required />
      </Field>
      <Field label="رقم الهاتف" htmlFor="phone" required hint="بصيغة +249" error={state?.errors?.phone}>
        <Input id="phone" name="phone" type="tel" dir="ltr" defaultValue={member.phone} required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="المهنة" htmlFor="profession" required error={state?.errors?.profession}>
          <Input id="profession" name="profession" defaultValue={member.profession} required />
        </Field>
        <Field label="ولاية الإقامة" htmlFor="currentState" required error={state?.errors?.currentState}>
          <Input id="currentState" name="currentState" defaultValue={member.currentState} required />
        </Field>
      </div>
      <Field label="الاهتمامات" htmlFor="interests" hint="اكتب اهتماماً واحداً في كل سطر">
        <Input id="interests" name="interests" defaultValue={member.interests.join(', ')} />
      </Field>

      <SubmitButton pendingLabel="جارٍ الحفظ…">حفظ التعديلات</SubmitButton>
    </PersistentForm>
  );
}
