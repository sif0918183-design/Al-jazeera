import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { ButtonLink } from '@/components/ui/Button';

export const metadata: Metadata = {
  title: 'العضوية',
  description: 'الانضمام إلى حركة التحرير وحماية السيادة ومتابعة العضوية.',
};

export default function MembershipPage() {
  return (
    <>
      <PageHeader
        eyebrow="العضوية"
        title="الانضمام إلى حركة التحرير وحماية السيادة"
        description="أنشئ حسابك للانضمام ومتابعة عضويتك والاستفادة من الخدمات المتاحة للأعضاء."
      >
        <ButtonLink href="/register" variant="gold">انضم الآن</ButtonLink>
      </PageHeader>
      <section className="container-page py-14">
        <div className="mx-auto max-w-3xl rounded-2xl border border-ink-100 bg-white p-6 text-center shadow-soft sm:p-10">
          <h2 className="text-2xl font-heading font-bold text-ink">ابدأ رحلتك معنا</h2>
          <p className="mt-4 text-sm leading-8 text-ink-500">
            أنشئ حسابك وأكمل بياناتك الأساسية، ثم يمكنك متابعة ملفك وبيانات عضويتك من المساحة الشخصية.
          </p>
          <ButtonLink href="/register" variant="gold" className="mt-6">إنشاء حساب عضو</ButtonLink>
        </div>
      </section>
    </>
  );
}
