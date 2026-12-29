import type { Metadata } from 'next';
import Link from 'next/link';
import { HandHeart, Users } from 'lucide-react';
import { getCurrentUser } from '@/lib/session';
import { prisma } from '@/lib/db';
import { flags } from '@/lib/env';
import { PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Surface';
import { Alert } from '@/components/ui/Alert';
import { Badge, statusTone } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { VolunteerForm } from '@/components/forms/VolunteerForm';
import { formatDate } from '@/lib/utils';
import { ui } from '@/lib/i18n/ar';

export const metadata: Metadata = {
  title: 'التطوع',
  description: 'التطوع في لجان حركة التحرير وحماية السيادة – ولاية الجزيرة.',
};

export const dynamic = 'force-dynamic';

export default async function VolunteerPage() {
  const user = flags.database ? await getCurrentUser().catch(() => null) : null;
  const applications =
    user && flags.database
      ? await prisma.volunteerApplication.findMany({ where: { memberId: user.id }, orderBy: { createdAt: 'desc' } })
      : [];

  return (
    <>
      <PageHeader
        eyebrow="المشاركة"
        title="التطوع"
        description="التطوع متاح للأعضاء. أرسل طلبك مع اللجنة التي تفضّل العمل فيها ومهاراتك."
      />

      <div className="container-page grid gap-8 py-14 lg:grid-cols-[1fr_1.1fr]">
        <section className="space-y-5">
          <h2 className="text-2xl">لماذا التطوع؟</h2>
          <p className="text-sm leading-8 text-ink-700">
            يعتمد عمل الحركة على مشاركة الأعضاء في اللجان والأنشطة. التطوع لا يتطلب اشتراكاً مدفوعاً، لكنه يتطلب
            عضوية نشطة.
          </p>
          <ul className="space-y-3 text-sm leading-7 text-ink-700">
            <li className="flex gap-2">
              <Users className="mt-1 h-4 w-4 shrink-0 text-primary-500" aria-hidden />
              العمل في اللجان التنظيمية والإعلامية والخدمية.
            </li>
            <li className="flex gap-2">
              <HandHeart className="mt-1 h-4 w-4 shrink-0 text-primary-500" aria-hidden />
              المشاركة في الفعاليات والأنشطة الميدانية.
            </li>
          </ul>

          {applications.length > 0 ? (
            <Panel>
              <h3 className="text-lg">طلباتك السابقة</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {applications.map((application) => (
                  <li key={application.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-100 px-3 py-2">
                    <span className="font-semibold text-ink">{application.committee}</span>
                    <span className="text-xs text-ink-500">{formatDate(application.createdAt)}</span>
                    <Badge tone={statusTone(application.status)}>{ui.status[application.status]}</Badge>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </section>

        <div>
          {user ? (
            <Panel>
              <h2 className="mb-4 text-lg">طلب تطوع جديد</h2>
              <VolunteerForm />
            </Panel>
          ) : (
            <Panel className="text-center">
              <h2 className="text-lg">التطوع يتطلب حساباً</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-7 text-ink-500">
                أنشئ حساب عضوية مجاناً ثم أكمل طلب التطوع من هذه الصفحة.
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <ButtonLink href="/register">إنشاء حساب</ButtonLink>
                <ButtonLink href="/login" variant="outline">
                  تسجيل الدخول
                </ButtonLink>
              </div>
              <p className="mt-4 text-xs text-ink-500">
                لديك حساب بالفعل؟{' '}
                <Link href="/login?next=/volunteer" className="font-semibold text-primary-600">
                  الدخول للمتابعة
                </Link>
              </p>
            </Panel>
          )}

          <Alert tone="info" className="mt-4">
            تُراجع طلبات التطوع من مسؤول التطوع، وتصلك النتيجة كإشعار في لوحة العضو.
          </Alert>
        </div>
      </div>
    </>
  );
}
