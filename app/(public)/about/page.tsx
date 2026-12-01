import type { Metadata } from 'next';
import Image from 'next/image';
import { about, placeholder } from '@/content/placeholders';
import { site } from '@/lib/i18n/ar';
import { imagekitUrl } from '@/lib/imagekit';
import { getPage, getPageSections } from '@/server/services/content';
import { PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Surface';
import { Badge } from '@/components/ui/Badge';

export const revalidate = 120;

export const metadata: Metadata = {
  title: 'من نحن',
  description: 'التعريف بحركة تحرير الجزيرة – السودان ورسالتها ورؤيتها وقيادتها.',
};

export default async function AboutPage() {
  const [page, sections] = await Promise.all([getPage('about'), getPageSections('about')]);
  const heroImage = imagekitUrl(page?.imageKey, 'w-1200,h-600,fo-auto');

  return (
    <>
      <PageHeader
        eyebrow="التعريف"
        title={page?.title ?? 'من نحن'}
        description="حركة تحرير الجزيرة – السودان: حركة سياسية وتنظيمية تأسست في أكتوبر 2024م."
      />

      {heroImage ? (
        <div className="container-page pt-10">
          <div className="overflow-hidden rounded-3xl border border-ink-100 bg-surface-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={heroImage} alt="" className="h-auto max-h-[420px] w-full object-cover" />
          </div>
        </div>
      ) : null}

      <div className="container-page grid gap-10 py-14 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-10">
          <section>
            <h2 className="text-2xl">التعريف بالحركة</h2>
            {page?.intro ? (
              <div className="prose-ar mt-4" dangerouslySetInnerHTML={{ __html: page.intro }} />
            ) : (
              <div className="prose-ar mt-4">
                {about.intro.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            )}
          </section>

          {sections.length > 0 ? (
            sections.map((section) => (
              <section key={section.id}>
                <h2 className="text-2xl">{section.title}</h2>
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
                <div className="prose-ar mt-4" dangerouslySetInnerHTML={{ __html: section.body }} />
              </section>
            ))
          ) : (
            <>
              <section className="grid gap-5 sm:grid-cols-2">
                {[
                  { title: 'الرسالة', body: about.mission },
                  { title: 'الرؤية', body: about.vision },
                ].map((item) => (
                  <Panel key={item.title} className="border-s-4 border-s-accent-400">
                    <h3 className="text-lg">{item.title}</h3>
                    <p className="mt-3 text-sm leading-8 text-ink-500">{item.body}</p>
                  </Panel>
                ))}
              </section>

              <section>
                <h2 className="text-2xl">السياق والدوافع</h2>
                <p className="mt-4 rounded-2xl border border-dashed border-ink-200 bg-white/60 p-6 text-sm leading-8 text-ink-500">
                  {about.context}
                </p>
              </section>

              <section>
                <h2 className="text-2xl">القيادة</h2>
                <div className="mt-5 flex flex-col gap-5 rounded-2xl border border-ink-100 bg-white p-6 shadow-soft sm:flex-row sm:items-center">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-primary-50 font-heading text-2xl font-extrabold text-primary-600">
                    م.ب
                  </div>
                  <div>
                    <h3 className="text-lg">{about.leadership[0]?.name}</h3>
                    <p className="text-sm font-semibold text-accent-600">{about.leadership[0]?.role}</p>
                    <p className="mt-2 text-sm leading-7 text-ink-500">{placeholder}</p>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>

        <aside className="space-y-5">
          <Panel>
            <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-full bg-ink-900 ring-1 ring-accent-400/40">
              <Image src="/brand/logo-mark-light.png" alt={`شعار ${site.name}`} width={130} height={130} className="h-28 w-28 object-contain" />
            </div>
            <div className="mt-6 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3 border-b border-ink-100 pb-2">
                <span className="text-ink-500">الاسم الرسمي</span>
                <span className="font-semibold text-ink">{site.name}</span>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-ink-100 pb-2">
                <span className="text-ink-500">تاريخ التأسيس</span>
                <span className="font-semibold text-ink">{site.founded}</span>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-ink-100 pb-2">
                <span className="text-ink-500">المؤسس والقائد</span>
                <span className="font-semibold text-ink">{site.founder}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-500">الطبيعة</span>
                <span className="font-semibold text-ink">سياسية وتنظيمية</span>
              </div>
            </div>
          </Panel>

          <Panel className="bg-primary-50/60">
            <Badge tone="gold">الشعار النصي</Badge>
            <p className="mt-3 font-heading text-lg text-primary-800">{site.tagline}</p>
            <p className="mt-1 text-sm text-primary-700">{site.slogan}</p>
          </Panel>
        </aside>
      </div>
    </>
  );
}
