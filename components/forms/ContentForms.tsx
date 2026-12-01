'use client';

import { useActionState } from 'react';
import { saveNewsAction, saveStatementAction } from '@/actions/admin';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { PersistentForm } from './PersistentForm';
import { ImageUploadField } from './ImageUploadField';

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export type StatementInitial = {
  id: string;
  statementNo: string;
  title: string;
  slug: string;
  content: string;
  issuedAt: string;
  coverImage: string | null;
  coverUrl: string | null;
};

export type NewsInitial = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  type: string;
  coverImage: string | null;
  coverUrl: string | null;
};

export function StatementForm({ initial }: { initial?: StatementInitial }) {
  const [state, formAction] = useActionState<ActionState, FormData>(saveStatementAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-3">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}
      {initial ? <input type="hidden" name="id" value={initial.id} /> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="رقم البيان" htmlFor="statementNo" required error={state?.errors?.statementNo}>
          <Input
            id="statementNo"
            name="statementNo"
            placeholder="TJ-S-2026-004"
            dir="ltr"
            required
            defaultValue={initial?.statementNo}
          />
        </Field>
        <Field label="تاريخ الإصدار" htmlFor="issuedAt" required error={state?.errors?.issuedAt}>
          <Input id="issuedAt" name="issuedAt" type="date" defaultValue={initial?.issuedAt ?? today()} required />
        </Field>
      </div>
      <Field label="العنوان" htmlFor="statement-title" required error={state?.errors?.title}>
        <Input id="statement-title" name="title" required defaultValue={initial?.title} />
      </Field>
      <Field label="الرابط (slug)" htmlFor="statement-slug" required hint="حروف وأرقام وشرطات فقط" error={state?.errors?.slug}>
        <Input id="statement-slug" name="slug" dir="ltr" required defaultValue={initial?.slug} />
      </Field>
      <ImageUploadField
        name="coverImage"
        folder="statements"
        defaultValue={initial?.coverImage}
        defaultUrl={initial?.coverUrl}
        label="صورة البيان"
      />
      <Field label="النص" htmlFor="statement-content" required hint="يُعقَّم HTML تلقائياً قبل النشر" error={state?.errors?.content}>
        <Textarea id="statement-content" name="content" className="min-h-40" required defaultValue={initial?.content} />
      </Field>
      <SubmitButton pendingLabel="جارٍ الحفظ…">{initial ? 'حفظ التعديلات' : 'نشر البيان'}</SubmitButton>
    </PersistentForm>
  );
}

export function NewsForm({ initial }: { initial?: NewsInitial }) {
  const [state, formAction] = useActionState<ActionState, FormData>(saveNewsAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-3">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}
      {initial ? <input type="hidden" name="id" value={initial.id} /> : null}
      <Field label="العنوان" htmlFor="news-title" required error={state?.errors?.title}>
        <Input id="news-title" name="title" required defaultValue={initial?.title} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="الرابط (slug)" htmlFor="news-slug" required error={state?.errors?.slug}>
          <Input id="news-slug" name="slug" dir="ltr" required defaultValue={initial?.slug} />
        </Field>
        <Field label="النوع" htmlFor="news-type" required>
          <Select id="news-type" name="type" defaultValue={initial?.type ?? 'NEWS'}>
            <option value="NEWS">خبر</option>
            <option value="PRESS_RELEASE">بيان صحفي</option>
          </Select>
        </Field>
      </div>
      <Field label="الملخص" htmlFor="news-excerpt" required error={state?.errors?.excerpt}>
        <Input id="news-excerpt" name="excerpt" required defaultValue={initial?.excerpt} />
      </Field>
      <ImageUploadField
        name="coverImage"
        folder="news"
        defaultValue={initial?.coverImage}
        defaultUrl={initial?.coverUrl}
        label="صورة الخبر"
      />
      <Field label="النص" htmlFor="news-content" required error={state?.errors?.content}>
        <Textarea id="news-content" name="content" className="min-h-40" required defaultValue={initial?.content} />
      </Field>
      <SubmitButton pendingLabel="جارٍ الحفظ…">{initial ? 'حفظ التعديلات' : 'نشر الخبر'}</SubmitButton>
    </PersistentForm>
  );
}
