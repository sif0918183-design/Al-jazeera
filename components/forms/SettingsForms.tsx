'use client';

import { useActionState } from 'react';
import { updatePlanAction, updateSettingsAction } from '@/actions/admin';
import type { ActionState } from '@/actions/types';
import { Alert } from '@/components/ui/Alert';
import { Checkbox, Field, Input, Textarea } from '@/components/ui/Field';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { tiers } from '@/lib/i18n/ar';
import { PersistentForm } from './PersistentForm';

export function SettingsForm({ settings }: { settings: Record<string, string> }) {
  const [state, formAction] = useActionState<ActionState, FormData>(updateSettingsAction, null);

  return (
    <PersistentForm action={formAction} state={state} className="space-y-4">
      {state?.message ? <Alert tone={state.ok ? 'success' : 'error'}>{state.message}</Alert> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="اسم البنك" htmlFor="bankName" required error={state?.errors?.bankName}>
          <Input id="bankName" name="bankName" defaultValue={settings['bank.name'] ?? ''} required />
        </Field>
        <Field
          label="رقم الحساب"
          htmlFor="bankAccountNumber"
          required
          error={state?.errors?.bankAccountNumber}
        >
          <Input
            id="bankAccountNumber"
            name="bankAccountNumber"
            dir="ltr"
            defaultValue={settings['bank.accountNumber'] ?? ''}
            required
          />
        </Field>
        <Field label="المستفيد" htmlFor="bankBeneficiary" required error={state?.errors?.bankBeneficiary}>
          <Input
            id="bankBeneficiary"
            name="bankBeneficiary"
            defaultValue={settings['bank.beneficiary'] ?? ''}
            required
          />
        </Field>
        <Field label="رسالة الدعم أسفل بيانات الحساب" htmlFor="supportMessage" required error={state?.errors?.supportMessage}>
          <Textarea
            id="supportMessage"
            name="supportMessage"
            defaultValue={settings['support.bankMessage'] ?? 'للدعم المالي المرتبط بعضوية، ارفع إشعار التحويل من لوحة العضو ليتم اعتماده من المسؤول المالي.'}
            required
          />
        </Field>
        <Field label="بريد التواصل" htmlFor="contactEmail" required error={state?.errors?.contactEmail}>
          <Input
            id="contactEmail"
            name="contactEmail"
            type="email"
            dir="ltr"
            defaultValue={settings['contact.email'] ?? ''}
            required
          />
        </Field>
        <Field label="الشعار النصي" htmlFor="tagline" required error={state?.errors?.tagline}>
          <Input id="tagline" name="tagline" defaultValue={settings['site.tagline'] ?? ''} required />
        </Field>
        <Field label="حذف ملفات الهوية تلقائياً بعد (أيام)" htmlFor="identityAutoPurgeDays" hint="0 = معطّل">
          <Input
            id="identityAutoPurgeDays"
            name="identityAutoPurgeDays"
            type="number"
            min={0}
            max={3650}
            defaultValue={settings['identity.autoPurgeDays'] ?? '0'}
          />
        </Field>
      </div>

      <Checkbox
        name="cardShowPhoto"
        label="إظهار الصورة الشخصية على البطاقة (معطّل افتراضياً)"
        defaultChecked={settings['card.showPhoto'] === 'true'}
      />

      <SubmitButton pendingLabel="جارٍ الحفظ…">حفظ الإعدادات</SubmitButton>
    </PersistentForm>
  );
}

export function PlanForm({
  plan,
}: {
  plan: {
    tier: string;
    nameAr: string;
    priceSdg: number;
    durationDays: number | null;
    includesCard: boolean;
    benefits: string[];
  };
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(updatePlanAction, null);

  return (
    <PersistentForm
      action={formAction}
      state={state}
      className="space-y-3 rounded-xl border border-ink-100 p-4"
    >
      <input type="hidden" name="tier" value={plan.tier} />
      <div className="flex items-center justify-between">
        <p className="font-heading font-bold text-ink">{tiers[plan.tier] ?? plan.nameAr}</p>
        {state?.message ? (
          <span
            className={
              state.ok ? 'text-xs font-semibold text-emerald-700' : 'text-xs font-semibold text-red-700'
            }
          >
            {state.message}
          </span>
        ) : null}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="السعر (ج.س)" htmlFor={`price-${plan.tier}`}>
          <Input
            id={`price-${plan.tier}`}
            name="priceSdg"
            type="number"
            min={0}
            defaultValue={plan.priceSdg}
          />
        </Field>
        <Field label="المدة (أيام)" htmlFor={`duration-${plan.tier}`} hint="0 = بلا انتهاء">
          <Input
            id={`duration-${plan.tier}`}
            name="durationDays"
            type="number"
            min={0}
            defaultValue={plan.durationDays ?? 0}
          />
        </Field>
      </div>
      <Field label="المزايا" htmlFor={`benefits-${plan.tier}`} hint="ميزة في كل سطر">
        <Textarea
          id={`benefits-${plan.tier}`}
          name="benefits"
          className="min-h-20"
          defaultValue={plan.benefits.join('\n')}
        />
      </Field>
      <Checkbox name="includesCard" label="تتضمن بطاقة إلكترونية" defaultChecked={plan.includesCard} />
      <SubmitButton variant="outline" pendingLabel="جارٍ الحفظ…">
        حفظ الفئة
      </SubmitButton>
    </PersistentForm>
  );
}
