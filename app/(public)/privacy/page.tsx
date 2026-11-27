import type { Metadata } from 'next';
import { draftNotice, privacySections } from '@/content/placeholders';
import { PageHeader } from '@/components/layout/PageHeader';
import { Alert } from '@/components/ui/Alert';

export const metadata: Metadata = {
  title: 'سياسة الخصوصية',
  description: 'سياسة الخصوصية: ما نجمعه من بيانات، ولماذا، ومن يصل إليه، ومدة الاحتفاظ، وكيف تُحذف.',
};

export default function PrivacyPage() {
  return (
    <>
      <PageHeader
        eyebrow="الخصوصية"
        title="سياسة الخصوصية"
        description="نطبّق مبدأ أقل قدر من البيانات، ونخزّن ملفات الهوية في حاوية خاصة مشفّرة، ولا نخزّن رقم الهوية الوطنية."
      />
      <div className="container-page max-w-3xl py-14">
        <Alert tone="warning" title="مسودة">
          {draftNotice}
        </Alert>
        <div className="mt-8 space-y-8">
          {privacySections.map((section) => (
            <section key={section.title}>
              <h2 className="text-xl">{section.title}</h2>
              <p className="mt-3 text-sm leading-8 text-ink-700">{section.body}</p>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
