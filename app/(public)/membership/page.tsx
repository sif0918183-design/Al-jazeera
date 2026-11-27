import type { Metadata } from 'next';
import Link from 'next/link';
import { Building2, CreditCard, ShieldCheck, Wallet } from 'lucide-react';
import { getBankDetails, getPlans } from '@/server/services/content';
import { membershipFaq } from '@/content/placeholders';
import { PageHeader } from '@/components/layout/PageHeader';
import { PlanCard } from '@/components/cards/PlanCard';
import { Panel } from '@/components/ui/Surface';
import { Alert } from '@/components/ui/Alert';
import { ButtonLink } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';

export const metadata: Metadata = {
  title: 'العضوية',
  description: 'فئات عضوية حركة تحرير الجزيرة، والمزايا، وطريقة الدفع، والأسئلة الشائعة.',
};

export const revalidate = 300;

const steps = [
  { title: 'سجّل حساباً', body: 'عضوية أساسية مجانية تُفعّل بعد تأكيد البريد الإلكتروني.' },
  { title: 'اختر الفئة', body: 'اختر الفئة المناسبة من لوحة العضو، وستظهر لك بيانات الحساب البنكي.' },
  { title: 'حوّل وارفع الإشعار', body: 'حوّل المبلغ ثم ارفع صورة الإشعار مع تاريخ التحويل والمبلغ.' },
  { title: 'اعتماد ومراجعة', body: 'يعتمد المسؤول المالي الدفع، ثم تُكمل التحقق من الهوية لإصدار البطاقة.' },
];

export default async function MembershipPage() {
  const [plans, bank] = await Promise.all([getPlans(), getBankDetails()]);

  return (
    <>
      <PageHeader
        eyebrow="العضوية"
        title="فئات العضوية"
        description="العضوية الأساسية مجانية. الفئات المدفوعة اختيارية وتمنح مزايا خدمية فقط، ولا تمنح أي صلاحيات سياسية."
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/register" variant="gold">
            انضم الآن
          </ButtonLink>
          <ButtonLink href="/dashboard/payment" variant="outline" className="border-white/20 bg-white/5 text-white hover:bg-white/10">
            رفع إشعار دفع
          </ButtonLink>
        </div>
      </PageHeader>

      <div className="container-page py-14">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan) => (
            <PlanCard key={plan.tier} plan={plan} featured={plan.tier === 'ORGANIZED'} />
          ))}
        </div>

        <Alert tone="info" className="mt-8" title="الدفع لا يمنح صلاحيات سياسية">
          الفئات المدفوعة مزايا خدمية (بطاقة عضوية، دعوات فعاليات، أولوية تدريب) ولا تمنح أي صلاحية سياسية أو تنظيمية.
          العضوية منفصلة عن الدعم المالي.
        </Alert>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <section>
            <h2 className="text-2xl">كيف تنضم؟</h2>
            <ol className="mt-5 space-y-4">
              {steps.map((step, index) => (
                <li key={step.title} className="flex gap-4 rounded-2xl border border-ink-100 bg-white p-5 shadow-soft">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 font-heading text-sm font-extrabold text-primary-700">
                    {index + 1}
                  </span>
                  <div>
                    <p className="font-heading font-bold text-ink">{step.title}</p>
                    <p className="mt-1 text-sm leading-7 text-ink-500">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <aside className="space-y-4">
            <Panel className="border-s-4 border-s-accent-400">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-accent-600" aria-hidden />
                <h2 className="text-lg">بيانات التحويل</h2>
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
                لا تُرسل صورة الإشعار عبر واتساب أو البريد. ارفعها من لوحة العضو فقط.
              </p>
            </Panel>

            <Panel>
              <h2 className="text-lg">حقوق وواجبات</h2>
              <ul className="mt-3 space-y-2 text-sm leading-7 text-ink-500">
                <li className="flex gap-2">
                  <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-primary-500" aria-hidden />
                  الحق في تصدير بياناتك وطلب حذفها.
                </li>
                <li className="flex gap-2">
                  <CreditCard className="mt-1 h-4 w-4 shrink-0 text-primary-500" aria-hidden />
                  الحصول على بطاقة إلكترونية عند استيفاء الشروط.
                </li>
                <li className="flex gap-2">
                  <Wallet className="mt-1 h-4 w-4 shrink-0 text-primary-500" aria-hidden />
                  دفع الاشتراك في موعده عند اختيار الفئات المدفوعة.
                </li>
              </ul>
            </Panel>
          </aside>
        </div>

        <section className="mt-14">
          <h2 className="text-2xl">الأسئلة الشائعة</h2>
          <div className="mt-5 space-y-3">
            {membershipFaq.map((item) => (
              <details key={item.q} className="group rounded-2xl border border-ink-100 bg-white p-5 shadow-soft">
                <summary className="cursor-pointer list-none font-heading font-bold text-ink marker:hidden">
                  {item.q}
                </summary>
                <p className="mt-3 text-sm leading-8 text-ink-500">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <div className="mt-12 rounded-2xl bg-primary-500 px-6 py-10 text-center text-white">
          <h2 className="text-2xl text-white">جاهز للانضمام؟</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-8 text-primary-50">
            ابدأ بعضوية مجانية، ثم رقّي عضويتك وقتما تشاء. للاستفسارات يمكنك{' '}
            <Link href="/contact" className="font-semibold underline">
              التواصل معنا
            </Link>
            .
          </p>
          <ButtonLink href="/register" variant="gold" className="mt-6">
            إنشاء حساب
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
