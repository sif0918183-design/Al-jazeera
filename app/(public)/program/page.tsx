import type { Metadata } from 'next';
import { program } from '@/content/placeholders';
import { imagekitUrl } from '@/lib/imagekit';
import { getPage, getPageSections } from '@/server/services/content';
import { PageHeader } from '@/components/layout/PageHeader';
import { Alert } from '@/components/ui/Alert';

export const revalidate = 120;

export const metadata: Metadata = {
  title: 'البرنامج السياسي',
  description: 'مبادئ حركة تحرير الجزيرة واستراتيجيتها والتزاماتها وأولوياتها.',
};

export default async function ProgramPage() {
  const [page, sections] = await Promise.all([getPage('program'), getPageSections('program')]);
  const heroImage = imagekitUrl(page?.imageKey, 'w-1200,h-600,fo-auto');
  const pendingSections = program.filter((section) => !section.body && section.points.length === 0).length;

  return (
    <>
      <PageHeader
        eyebrow="البرنامج"
        title={page?.title ?? 'البرنامج السياسي'}
        description="يتضمّن البرنامج المبادئ والاستراتيجية والالتزامات والأولويات. تُنشر النصوص الرسمية المعتمدة من الحركة في هذا القسم."
      />

      {heroImage ? (
        <div className="container-page pt-10">
          <div className="overflow-hidden rounded-3xl border border-ink-100 bg-surface-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={heroImage} alt="" className="h-auto max-h-[420px] w-full object-cover" />
          </div>
        </div>
      ) : null}

      <div className="container-page py-14">
        {page?.intro ? (
          <div className="prose-ar rounded-2xl border border-ink-100 bg-white p-6 shadow-soft" dangerouslySetInnerHTML={{ __html: page.intro }} />
        ) : null}

        {sections.length === 0 && pendingSections > 0 ? (
          <Alert tone="warning" title="بعض النصوص قيد الإعداد">
            الأقسام المعتمدة رسمياً من الحركة معروضة أدناه، وما تبقّى يُضاف من لوحة الإدارة عند اعتماده.
          </Alert>
        ) : null}

        <div className="mt-10 space-y-5">
          {sections.length > 0
            ? sections.map((section, index) => (
                <section
                  key={section.id}
                  className="grid gap-6 rounded-2xl border border-ink-100 bg-white p-6 shadow-soft sm:grid-cols-[auto_1fr] sm:p-8"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 font-heading text-lg font-extrabold text-primary-600">
                    {String(index + 1).padStart(2, '0')}
                  </div>
                  <div>
                    <h2 className="text-xl">{section.title}</h2>
                    {section.imageKey ? (
                      <div className="mt-4 overflow-hidden rounded-2xl border border-ink-100 bg-surface-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imagekitUrl(section.imageKey, 'w-900,h-500,fo-auto')}
                          alt=""
                          loading="lazy"
                          className="h-auto w-full object-cover"
                        />
                      </div>
                    ) : null}
                    <div className="prose-ar mt-3" dangerouslySetInnerHTML={{ __html: section.body }} />
                  </div>
                </section>
              ))
            : program.map((section, index) => (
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
                    {section.body ? (
                      <p className="mt-3 rounded-xl border border-dashed border-ink-200 bg-surface-muted/40 p-4 text-sm leading-8 text-ink-500">
                        {section.body}
                      </p>
                    ) : null}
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
