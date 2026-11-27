'use client';

import { useActionState } from 'react';
import { applyVolunteerAction } from '@/actions/volunteer';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { PersistentForm } from './PersistentForm';

export function VolunteerForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(applyVolunteerAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-4">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}

      <Field label="اللجنة المفضّلة" htmlFor="committee" required hint="مثال: اللجنة الإعلامية" error={state?.errors?.committee}>
        <Input id="committee" name="committee" required maxLength={60} />
      </Field>

      <Field label="المهارات" htmlFor="skills" hint="اكتب مهارة واحدة في كل سطر (اختياري)">
        <Input id="skills" name="skills" />
      </Field>

      <Field label="الدافع للمشاركة" htmlFor="motivation" required error={state?.errors?.motivation}>
        <Textarea id="motivation" name="motivation" required minLength={20} maxLength={1000} />
      </Field>

      <SubmitButton pendingLabel="جارٍ الإرسال…">إرسال طلب التطوع</SubmitButton>
    </PersistentForm>
  );
}
