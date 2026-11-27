'use client';

import { useActionState } from 'react';
import { Check, X } from 'lucide-react';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Textarea } from '@/components/ui/Field';
import { PersistentForm } from './PersistentForm';

type ReviewAction = (state: ActionState, formData: FormData) => Promise<ActionState>;

export function ReviewForm({
  action,
  idName,
  id,
  requireReason,
  compact,
}: {
  action: ReviewAction;
  idName: string;
  id: string;
  requireReason?: boolean;
  compact?: boolean;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, null);

  return (
    <PersistentForm action={formAction} state={state} className={compact ? 'space-y-2' : 'space-y-3'}>
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}
      <input type="hidden" name={idName} value={id} />
      <Textarea
        name="reason"
        placeholder={requireReason ? 'سبب الرفض (إلزامي عند الرفض)' : 'ملاحظة (اختيارية)'}
        className="min-h-16 text-sm"
        maxLength={500}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          name="decision"
          value="APPROVED"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary-500 px-3 text-xs font-bold text-white hover:bg-primary-600"
        >
          <Check className="h-3.5 w-3.5" aria-hidden />
          اعتماد
        </button>
        <button
          type="submit"
          name="decision"
          value="REJECTED"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-800 hover:bg-red-100"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
          رفض
        </button>
      </div>
    </PersistentForm>
  );
}
