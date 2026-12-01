'use client';

import { useActionState } from 'react';
import { savePageAction, savePageSectionAction } from '@/actions/content';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { PersistentForm } from './PersistentForm';
import { ImageUploadField } from './ImageUploadField';

export type PageInitial = {
  slug: 'about' | 'program';
  title: string;
  intro: string;
  imageKey: string | null;
  imageUrl: string | null;
};

export function PageHeaderForm({ initial }: { initial: PageInitial }) {
  const [state, formAction] = useActionState<ActionState, FormData>(savePageAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-3">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}
      <input type="hidden" name="slug" value={initial.slug} />
      <Field label="عنوان الصفحة" htmlFor={`${initial.slug}-title`} required error={state?.errors?.title}>
        <Input id={`${initial.slug}-title`} name="title" required defaultValue={initial.title} />
      </Field>
      <Field
        label="المقدمة"
        htmlFor={`${initial.slug}-intro`}
        hint="يمكن استخدام وسوم HTML بسيطة مثل <p> و<strong>، وتُعقَّم قبل الحفظ."
        error={state?.errors?.intro}
      >
        <Textarea id={`${initial.slug}-intro`} name="intro" className="min-h-32" defaultValue={initial.intro} />
      </Field>
      <ImageUploadField
        name="imageKey"
        folder="pages"
        defaultValue={initial.imageKey}
        defaultUrl={initial.imageUrl}
        label="صورة الصفحة"
      />
      <SubmitButton pendingLabel="جارٍ الحفظ…">حفظ الصفحة</SubmitButton>
    </PersistentForm>
  );
}

export type SectionInitial = {
  id: string;
  page: 'about' | 'program';
  title: string;
  body: string;
  imageKey: string | null;
  imageUrl: string | null;
  sortOrder: number;
  published: boolean;
};

export function PageSectionForm({ page, initial }: { page: 'about' | 'program'; initial?: SectionInitial }) {
  const [state, formAction] = useActionState<ActionState, FormData>(savePageSectionAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-3">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}
      <input type="hidden" name="page" value={page} />
      {initial ? <input type="hidden" name="id" value={initial.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
        <Field label="عنوان القسم" htmlFor={`${page}-section-title`} required error={state?.errors?.title}>
          <Input id={`${page}-section-title`} name="title" required defaultValue={initial?.title} />
        </Field>
        <Field label="الترتيب" htmlFor={`${page}-section-order`} error={state?.errors?.sortOrder}>
          <Input
            id={`${page}-section-order`}
            name="sortOrder"
            type="number"
            min={0}
            max={999}
            dir="ltr"
            defaultValue={initial?.sortOrder ?? 0}
          />
        </Field>
      </div>
      <Field
        label="نص القسم"
        htmlFor={`${page}-section-body`}
        required
        hint="وسوم HTML مسموحة ومُعقَّمة: p، strong، em، ul، ol، li، h2، h3، blockquote، a."
        error={state?.errors?.body}
      >
        <Textarea id={`${page}-section-body`} name="body" className="min-h-32" required defaultValue={initial?.body} />
      </Field>
      <ImageUploadField
        name="imageKey"
        folder="pages"
        defaultValue={initial?.imageKey}
        defaultUrl={initial?.imageUrl}
        label="صورة القسم"
      />
      <Field label="الحالة" htmlFor={`${page}-section-published`}>
        <Select id={`${page}-section-published`} name="published" defaultValue={initial?.published === false ? 'false' : 'true'}>
          <option value="true">ظاهر في الموقع</option>
          <option value="false">مخفي</option>
        </Select>
      </Field>
      <SubmitButton pendingLabel="جارٍ الحفظ…">{initial ? 'حفظ التعديلات' : 'إضافة القسم'}</SubmitButton>
    </PersistentForm>
  );
}
