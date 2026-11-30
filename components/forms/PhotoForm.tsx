'use client';

import { useActionState } from 'react';
import { uploadPhotoAction } from '@/actions/membership';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Field } from '@/components/ui/Field';
import { FileInput } from '@/components/ui/FileInput';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { PersistentForm } from './PersistentForm';

export function PhotoForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(uploadPhotoAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-4">
      {state && state.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}

      <Field label="صورة شخصية" htmlFor="photo" required hint="JPG أو PNG أو WebP، بحد أقصى 5MB">
        <FileInput id="photo" name="photo" accept="image/jpeg,image/png,image/webp" required />
      </Field>

      <SubmitButton pendingLabel="جارٍ الرفع…">حفظ الصورة</SubmitButton>
      <p className="text-xs leading-6 text-ink-500">
        تُحفظ الصورة في تخزين خاص وتُعرض عبر رابط موقّع قصير الأجل؛ لا يمكن الوصول إليها دون تسجيل الدخول.
      </p>
    </PersistentForm>
  );
}
