import type { Metadata } from 'next';
import { Building2, HeartHandshake, ShieldCheck } from 'lucide-react';
import { getBankDetails } from '@/server/services/content';
import { PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Surface';
import { CopyButton } from '@/components/ui/CopyButton';
import { ButtonLink } from '@/components/ui/Button';

export const metadata: Metadata = {
  title: 'ادعم الحركة',
  description: 'طرق دعم حركة التحرير وحماية السيادة – ولاية الجزيرة.',
};

export default async function SupportPage() {
  const bank = await getBankDetails();

  return (
    <>
      <PageHeader
        eyebrow="الدعم"
        title="ادعم الحركة"
        description="الدعم المالي منفصل عن العضوية، ولا يمنح أي صلاحيات سياسية أو تنظيمية."
      />

      <div className="container-page grid gap-8 py-14 lg:grid-cols-2">
        <section className="space-y-5">
          <h2 className="text-2xl">لماذا ندعم؟</h2>
          <p className="text-sm leading-8 text-ink-700">
            يسهم الدعم في تغطية تكاليف العمل التنظيمي والأنشطة والفعاليات. يمكنك اختيار عضوية مدفوعة من صفحة
            العضوية، أو دعم الحركة بتحويل مباشر. في الحالتين، تبقى العضوية منفصلة عن الدعم المالي.
          </p>
          <ul className="space-y-3 text-sm leading-7 text-ink-700">
            <li className="flex gap-2">
              <HeartHandshake className="mt-1 h-4 w-4 shrink-0 text-accent-500" aria-hidden />
              دعم الأنشطة والفعاليات والتدريب.
            </li>
            <li className="flex gap-2">
              <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-accent-500" aria-hidden />
              دعم البنية التقنية وحماية بيانات الأعضاء.
            </li>
          </ul>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/membership">فئات العضوية</ButtonLink>
            <ButtonLink href="/contact" variant="outline">
              تواصل معنا
            </ButtonLink>
          </div>
        </section>

        <Panel className="border-s-4 border-s-accent-400">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-accent-600" aria-hidden />
            <h2 className="text-lg">بيانات الحساب البنكي</h2>
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            {[
              ['البنك', bank.name],
              ['رقم الحساب', bank.accountNumber],
              ['المستفيد', bank.beneficiary],
              ['العملة', bank.currency === 'SDG' ? 'جنيه سوداني' : bank.currency],
              ['الطريقة', bank.method],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-2 border-b border-ink-100 pb-2 last:border-0 last:pb-0">
                <dt className="text-ink-500">{label}</dt>
                <dd className="flex items-center gap-2 font-semibold text-ink">
                  <span>{value}</span>
                  <CopyButton value={String(value)} />
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs leading-6 text-ink-500">
            للدعم المالي المرتبط بعضوية، ارفع إشعار التحويل من لوحة العضو ليتم اعتماده من المسؤول المالي.
          </p>
        </Panel>
      </div>
    </>
  );
}
