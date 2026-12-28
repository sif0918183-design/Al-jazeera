'use client';

import { useActionState } from 'react';
import { submitPaymentAction } from '@/actions/payment';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { FileInput } from '@/components/ui/FileInput';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { formatSdg } from '@/lib/utils';
import type { PlanView } from '@/server/services/content';
import { PersistentForm } from './PersistentForm';

export function PaymentForm({ plans, purpose = 'MEMBERSHIP' }: { plans: PlanView[]; purpose?: 'MEMBERSHIP' | 'CARD' }) {
  const [state, formAction] = useActionState<ActionState, FormData>(submitPaymentAction, null);
  const paidPlans = plans.filter((plan) => plan.priceSdg > 0);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-4">
      <input type="hidden" name="purpose" value={purpose} />
      {state && !state.ok && state.message ? <Alert tone="error">{state.message}</Alert> : null}

      {purpose === 'CARD' ? (
        <Alert tone="info" title="رسم استخراج البطاقة">
          50,000 جنيه سوداني. هذا الطلب مستقل عن اشتراك العضوية ولا يغيّر فئتك الحالية.
        </Alert>
      ) : (
        <Field label="الفئة المطلوبة" htmlFor="tier" required error={state?.errors?.tier}>
          <Select id="tier" name="tier" defaultValue={paidPlans[0]?.tier} required>
            {paidPlans.map((plan) => (
              <option key={plan.tier} value={plan.tier}>
                {plan.nameAr} — {formatSdg(plan.priceSdg)}
              </option>
            ))}
          </Select>
        </Field>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="المبلغ المحوَّل (ج.س)" htmlFor="transferAmount" required error={state?.errors?.transferAmount}>
          <Input id="transferAmount" name="transferAmount" type="number" min={100} step={1} inputMode="numeric" required />
        </Field>
        <Field label="تاريخ التحويل" htmlFor="transferDate" required error={state?.errors?.transferDate}>
          <Input id="transferDate" name="transferDate" type="date" required />
        </Field>
      </div>

      <Field label="رقم المرجع" htmlFor="referenceNo" hint="اختياري — رقم عملية التحويل" error={state?.errors?.referenceNo}>
        <Input id="referenceNo" name="referenceNo" dir="ltr" maxLength={40} />
      </Field>

      <Field label="ملاحظات" htmlFor="memberNote" hint="اختياري" error={state?.errors?.memberNote}>
        <Textarea id="memberNote" name="memberNote" maxLength={500} className="min-h-20" />
      </Field>

      <Field
        label="صورة إشعار التحويل"
        htmlFor="receipt"
        required
        hint="JPG، PNG، WebP أو PDF — بحد أقصى 5 ميجابايت"
        error={state?.errors?.receipt}
      >
        <FileInput id="receipt" name="receipt" accept="image/jpeg,image/png,image/webp,application/pdf" required />
      </Field>

      <SubmitButton className="w-full" pendingLabel="جارٍ رفع الإشعار…">
        إرسال طلب الاعتماد
      </SubmitButton>
      <p className="text-xs leading-6 text-ink-500">
        يُحفظ الإشعار في حاوية خاصة مشفّرة، ويُسجَّل كل وصول إليه في سجل التدقيق. لا تشارك بياناتك مع أي طرف آخر.
      </p>
    </PersistentForm>
  );
}
