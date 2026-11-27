import type { Metadata } from 'next';
import { draftNotice, termsSections } from '@/content/placeholders';
import { PageHeader } from '@/components/layout/PageHeader';
import { Alert } from '@/components/ui/Alert';

export const metadata: Metadata = {
  title: 'الشروط والأحكام',
  description: 'شروط استخدام الموقع والعضوية والبطاقة الإلكترونية.',
};

export default function TermsPage() {
  return (
    <>
      <PageHeader eyebrow="الشروط" title="الشروط والأحكام" description="تنظّم هذه الشروط استخدام الموقع والعضوية والبطاقة الإلكترونية." />
      <div className="container-page max-w-3xl py-14">
        <Alert tone="warning" title="مسودة">
          {draftNotice}
        </Alert>
        <div className="mt-8 space-y-8">
          {termsSections.map((section) => (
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
