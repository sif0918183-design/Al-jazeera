import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { requireAdminAccess } from '@/lib/session';
import { prisma } from '@/lib/db';
import { deleteJobFormAction } from '@/actions/content';
import { Panel, EmptyState } from '@/components/ui/Surface';
import { Badge } from '@/components/ui/Badge';
import { JobForm, type JobInitial } from '@/components/forms/JobForms';
import { imagekitUrl } from '@/lib/imagekit';
import { describeDbFailure } from '@/lib/db-errors';
import { DbFailureNotice } from '@/components/admin/DbFailureNotice';

export const dynamic = 'force-dynamic';

export default async function AdminJobsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  await requireAdminAccess('content:manage');
  const { edit } = await searchParams;

  let jobs: Awaited<ReturnType<typeof prisma.job.findMany>> = [];
  let editing: Awaited<ReturnType<typeof prisma.job.findUnique>> = null;
  let failure: ReturnType<typeof describeDbFailure> | null = null;

  try {
    [jobs, editing] = await Promise.all([
      prisma.job.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] }),
      edit ? prisma.job.findUnique({ where: { id: edit } }) : null,
    ]);
  } catch (error) {
    console.error('[admin/jobs] reading jobs failed:', error);
    failure = describeDbFailure(error);
  }

  const initial: JobInitial | undefined = editing
    ? {
        id: editing.id,
        title: editing.title,
        summary: editing.summary,
        url: editing.url,
        imageKey: editing.imageKey,
        imageUrl: imagekitUrl(editing.imageKey, 'w-200'),
        sortOrder: editing.sortOrder,
        published: editing.published,
      }
    : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">فرص العمل</h1>
        <p className="mt-2 text-sm text-ink-500">
          الفرص المعروضة في صفحة «فرص عمل». كل فرصة رابط خارجي يُفتح في تبويب جديد، ويمكن إضافة صورة لها.
        </p>
      </div>

      {failure ? <DbFailureNotice failure={failure} what="فرص العمل" /> : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Panel>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">{initial ? 'تعديل فرصة' : 'فرصة جديدة'}</h2>
            <div className="flex items-center gap-3">
              {initial ? (
                <Link href="/admin/jobs" className="text-xs font-semibold text-primary-600">
                  إلغاء التعديل
                </Link>
              ) : null}
              <Link href="/jobs" className="text-xs font-semibold text-primary-600">
                الصفحة العامة
              </Link>
            </div>
          </div>
          <JobForm key={initial?.id ?? 'new-job'} initial={initial} />
        </Panel>

        <Panel className="overflow-x-auto p-0">
          <h2 className="px-4 py-3 font-heading text-lg font-bold text-ink">الفرص المضافة</h2>
          {jobs.length === 0 ? (
            <div className="px-4 pb-4">
              <EmptyState title="لا توجد فرص بعد" description="أضف أول فرصة من النموذج المجاور." />
            </div>
          ) : (
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-y border-ink-100 text-xs text-ink-500">
                  <th className="px-4 py-3 text-start font-semibold">العنوان</th>
                  <th className="px-4 py-3 text-start font-semibold">الرابط</th>
                  <th className="px-4 py-3 text-start font-semibold">الحالة</th>
                  <th className="px-4 py-3 text-start font-semibold">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="px-4 py-3 font-semibold text-ink">{job.title}</td>
                    <td className="max-w-[180px] truncate px-4 py-3 text-xs text-ink-500" dir="ltr">
                      <a href={job.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-primary-600">
                        {job.url}
                        <ExternalLink className="h-3 w-3" aria-hidden />
                      </a>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={job.published ? 'success' : 'neutral'}>{job.published ? 'ظاهرة' : 'مخفية'}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Link href={`/admin/jobs?edit=${job.id}`} className="text-xs font-bold text-primary-600 hover:underline">
                          تعديل
                        </Link>
                        <form action={deleteJobFormAction}>
                          <input type="hidden" name="id" value={job.id} />
                          <button type="submit" className="text-xs font-bold text-red-700 hover:underline">
                            حذف
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>
    </div>
  );
}
