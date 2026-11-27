import type { Metadata } from 'next';
import { program } from '@/content/placeholders';
import { PageHeader } from '@/components/layout/PageHeader';
import { Alert } from '@/components/ui/Alert';

export const metadata: Metadata = {
  title: 'البرنامج السياسي',
  description: 'مبادئ حركة تحرير الجزيرة واستراتيجيتها والتزاماتها وأولوياتها.',
};

export default function ProgramPage() {
  return (
    <>
      <PageHeader
        eyebrow="البرنامج"
        title="البرنامج السياسي"
        description="يتضمّن البرنامج المبادئ والاستراتيجية والالتزامات والأولويات. تُنشر النصوص الرسمية المعتمدة من الحركة في هذا القسم."
      />

      <div className="container-page py-14">
        <Alert tone="warning" title="النصوص قيد الإعداد">
          هذا القسم يعرض الهيكل النهائي للبرنامج. النصوص التفصيلية ستُضاف من لوحة الإدارة عند اعتمادها رسمياً من
          الحركة.
        </Alert>

        <div className="mt-10 space-y-5">
          {program.map((section, index) => (
            <section
              key={section.id}
              id={section.id}
              className="grid gap-6 rounded-2xl border border-ink-100 bg-white p-6 shadow-soft sm:grid-cols-[auto_1fr] sm:p-8"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 font-heading text-lg font-extrabold text-primary-600">
                {String(index + 1).padStart(2, '0')}
              </div>
              <div>
                <h2 className="text-xl">{section.title}</h2>
                <p className="mt-3 rounded-xl border border-dashed border-ink-200 bg-surface-muted/40 p-4 text-sm leading-8 text-ink-500">
                  {section.body}
                </p>
                {section.points.length > 0 ? (
                  <ul className="mt-4 list-disc space-y-2 ps-6 text-sm leading-7 text-ink-700">
                    {section.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
