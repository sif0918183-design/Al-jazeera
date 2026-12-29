import type { Metadata } from 'next';
import { ArrowUpLeft, Briefcase } from 'lucide-react';
import { getJobs } from '@/server/services/content';
import { imagekitUrl } from '@/lib/imagekit';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui/Surface';
import { buttonClasses } from '@/components/ui/Button';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'فرص عمل',
  description: 'فرص عمل متاحة يُعلن عنها بالتعاون مع شركاء حركة التحرير وحماية السيادة – ولاية الجزيرة.',
};

export default async function JobsPage() {
  const jobs = await getJobs();

  return (
    <>
      <PageHeader
        eyebrow="الوظائف"
        title="فرص عمل"
        description="فرص عمل متاحة حالياً. التقديم يتم عبر رابط كل فرصة، ويُفتح في نافذة جديدة."
      />

      <div className="container-page py-14">
        {jobs.length === 0 ? (
          <EmptyState title="لا توجد فرص عمل معلنة حالياً" description="ستظهر الفرص الجديدة هنا فور نشرها." />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {jobs.map((job) => (
              <article
                key={job.id}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-soft transition-shadow hover:shadow-lift"
              >
                {job.imageKey ? (
                  <div className="h-44 w-full overflow-hidden bg-surface-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imagekitUrl(job.imageKey, 'w-600,h-352,fo-auto')}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex h-24 items-center justify-center bg-primary-50 text-primary-600">
                    <Briefcase className="h-7 w-7" aria-hidden />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-6">
                  <h2 className="text-lg leading-snug">{job.title}</h2>
                  {job.summary ? (
                    <p className="mt-3 flex-1 text-sm leading-7 text-ink-500">{job.summary}</p>
                  ) : (
                    <div className="flex-1" />
                  )}
                  <a
                    href={job.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClasses('outline', 'sm', 'mt-5 self-start')}
                  >
                    تفاصيل الفرصة والتقديم
                    <ArrowUpLeft className="ms-1 h-4 w-4" aria-hidden />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
