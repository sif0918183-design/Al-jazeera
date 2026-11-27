import { requireAdminAccess } from '@/lib/session';
import { getPlans, getSiteSettings } from '@/server/services/content';
import { Panel } from '@/components/ui/Surface';
import { PlanForm, SettingsForm } from '@/components/forms/SettingsForms';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  await requireAdminAccess('settings:manage');

  const [settings, plans] = await Promise.all([getSiteSettings(), getPlans()]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">الإعدادات</h1>
        <p className="mt-2 text-sm text-ink-500">
          بيانات الحساب البنكي ومعلومات التواصل والشعارات وأسعار الفئات. تُقرأ هذه القيم من قاعدة البيانات ولا تُثبَّت في
          الشيفرة.
        </p>
      </div>

      <Panel>
        <h2 className="mb-4 font-heading text-lg font-bold text-ink">بيانات عامة ودفع</h2>
        <SettingsForm settings={settings} />
      </Panel>

      <Panel>
        <h2 className="mb-4 font-heading text-lg font-bold text-ink">فئات العضوية</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          {plans.map((plan) => (
            <PlanForm
              key={plan.tier}
              plan={{
                tier: plan.tier,
                nameAr: plan.nameAr,
                priceSdg: plan.priceSdg,
                durationDays: plan.durationDays,
                includesCard: plan.includesCard,
                benefits: plan.benefits,
              }}
            />
          ))}
        </div>
      </Panel>
    </div>
  );
}
