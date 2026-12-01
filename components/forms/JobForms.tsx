'use client';

import { useActionState } from 'react';
import { saveJobAction } from '@/actions/content';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { PersistentForm } from './PersistentForm';
import { ImageUploadField } from './ImageUploadField';

export type JobInitial = {
  id: string;
  title: string;
  summary: string | null;
  url: string;
  imageKey: string | null;
  imageUrl: string | null;
  sortOrder: number;
  published: boolean;
};

export function JobForm({ initial }: { initial?: JobInitial }) {
  const [state, formAction] = useActionState<ActionState, FormData>(saveJobAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-3">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}
      {initial ? <input type="hidden" name="id" value={initial.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
        <Field label="المسمى الوظيفي" htmlFor="job-title" required error={state?.errors?.title}>
          <Input id="job-title" name="title" required defaultValue={initial?.title} />
        </Field>
        <Field label="الترتيب" htmlFor="job-order" error={state?.errors?.sortOrder}>
          <Input id="job-order" name="sortOrder" type="number" min={0} max={999} dir="ltr" defaultValue={initial?.sortOrder ?? 0} />
        </Field>
      </div>
      <Field label="الوصف المختصر" htmlFor="job-summary" error={state?.errors?.summary}>
        <Textarea id="job-summary" name="summary" className="min-h-20" defaultValue={initial?.summary ?? ''} />
      </Field>
      <Field
        label="رابط التقديم"
        htmlFor="job-url"
        required
        hint="رابط خارجي يبدأ بـ https:// ويُفتح في تبويب جديد."
        error={state?.errors?.url}
      >
        <Input id="job-url" name="url" dir="ltr" required placeholder="https://example.com/job" defaultValue={initial?.url ?? ''} />
      </Field>
      <ImageUploadField name="imageKey" folder="jobs" defaultValue={initial?.imageKey} defaultUrl={initial?.imageUrl} label="صورة الوظيفة" />
      <Field label="الحالة" htmlFor="job-published">
        <Select id="job-published" name="published" defaultValue={initial?.published === false ? 'false' : 'true'}>
          <option value="true">ظاهرة في الموقع</option>
          <option value="false">مخفية</option>
        </Select>
      </Field>
      <SubmitButton pendingLabel="جارٍ الحفظ…">{initial ? 'حفظ التعديلات' : 'إضافة فرصة عمل'}</SubmitButton>
    </PersistentForm>
  );
}
