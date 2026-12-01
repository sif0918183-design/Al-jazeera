import Link from 'next/link';
import { requireAdminAccess } from '@/lib/session';
import { prisma } from '@/lib/db';
import { deletePageSectionFormAction } from '@/actions/content';
import { Panel, EmptyState } from '@/components/ui/Surface';
import { Badge } from '@/components/ui/Badge';
import { PageHeaderForm, PageSectionForm, type SectionInitial } from '@/components/forms/PageForms';
import { imagekitUrl } from '@/lib/imagekit';
import { about as aboutPlaceholder, program as programPlaceholder } from '@/content/placeholders';
import { describeDbFailure } from '@/lib/db-errors';
import { DbFailureNotice } from '@/components/admin/DbFailureNotice';

export const dynamic = 'force-dynamic';

type Slug = 'about' | 'program';

const PAGES: { slug: Slug; label: string; publicHref: string }[] = [
  { slug: 'about', label: 'من نحن', publicHref: '/about' },
  { slug: 'program', label: 'البرنامج', publicHref: '/program' },
];

function defaultIntro(slug: Slug): string {
  if (slug === 'about') return aboutPlaceholder.intro.map((paragraph) => `<p>${paragraph}</p>`).join('\n');
  return '<p>يتضمّن البرنامج المبادئ والاستراتيجية والالتزامات والأولويات.</p>';
}

function defaultTitle(slug: Slug): string {
  return slug === 'about' ? 'من نحن' : 'البرنامج السياسي';
}

export default async function AdminPagesPage({
  searchParams,
}: {
  searchParams: Promise<{ editSection?: string }>;
}) {
  await requireAdminAccess('content:manage');
  const { editSection } = await searchParams;

  let pages: Awaited<ReturnType<typeof prisma.page.findMany>> = [];
  let sections: Awaited<ReturnType<typeof prisma.pageSection.findMany>> = [];
  let editing: Awaited<ReturnType<typeof prisma.pageSection.findUnique>> = null;
  let failure: ReturnType<typeof describeDbFailure> | null = null;

  try {
    [pages, sections, editing] = await Promise.all([
      prisma.page.findMany({ where: { slug: { in: ['about', 'program'] } } }),
      prisma.pageSection.findMany({
        where: { page: { in: ['about', 'program'] } },
        orderBy: [{ page: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
      }),
      editSection ? prisma.pageSection.findUnique({ where: { id: editSection } }) : null,
    ]);
  } catch (error) {
    console.error('[admin/pages] reading pages failed:', error);
    failure = describeDbFailure(error);
  }

  const pageMap = new Map(pages.map((page) => [page.slug, page]));

  const editingInitial: SectionInitial | undefined = editing
    ? {
        id: editing.id,
        page: editing.page === 'program' ? 'program' : 'about',
        title: editing.title,
        body: editing.body,
        imageKey: editing.imageKey,
        imageUrl: imagekitUrl(editing.imageKey, 'w-200'),
        sortOrder: editing.sortOrder,
        published: editing.published,
      }
    : undefined;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl">الصفحات</h1>
        <p className="mt-2 text-sm text-ink-500">
          تحرير أقسام «من نحن» و«البرنامج» وصورها. ما تكتبه هنا يظهر مباشرة في الصفحة العامة، ولو لم تُضف أقساماً
          تظل النصوص الافتراضية معروضة.
        </p>
      </div>

      {failure ? <DbFailureNotice failure={failure} what="الصفحات وأقسامها" /> : null}

      {PAGES.map(({ slug, label, publicHref }) => {
        const page = pageMap.get(slug);
        const pageSections = sections.filter((section) => section.page === slug);
        const fallbackSections =
          slug === 'program'
            ? programPlaceholder.map((section, index) => ({
                id: section.id,
                title: section.title,
                sortOrder: index,
              }))
            : [];

        return (
          <section key={slug} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl">{label}</h2>
              <Link href={publicHref} className="text-xs font-semibold text-primary-600">
                عرض الصفحة العامة
              </Link>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Panel>
                <h3 className="mb-4 font-heading text-lg font-bold text-ink">ترويسة الصفحة</h3>
                <PageHeaderForm
                  key={`${slug}-${page?.updatedAt.toISOString() ?? 'default'}`}
                  initial={{
                    slug,
                    title: page?.title ?? defaultTitle(slug),
                    intro: page?.content ?? defaultIntro(slug),
                    imageKey: page?.imageKey ?? null,
                    imageUrl: imagekitUrl(page?.imageKey, 'w-200'),
                  }}
                />
              </Panel>

              <Panel>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h3 className="font-heading text-lg font-bold text-ink">
                    {editingInitial && editingInitial.page === slug ? 'تعديل قسم' : 'قسم جديد'}
                  </h3>
                  {editingInitial && editingInitial.page === slug ? (
                    <Link href="/admin/pages" className="text-xs font-semibold text-primary-600">
                      إلغاء التعديل
                    </Link>
                  ) : null}
                </div>
                <PageSectionForm
                  key={editingInitial && editingInitial.page === slug ? editingInitial.id : `${slug}-new`}
                  page={slug}
                  initial={editingInitial && editingInitial.page === slug ? editingInitial : undefined}
                />
              </Panel>
            </div>

            <Panel className="overflow-x-auto p-0">
              {pageSections.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    title="لا توجد أقسام محفوظة"
                    description={
                      fallbackSections.length > 0
                        ? 'الصفحة تعرض الأقسام الافتراضية أدناه. أضف قسماً لتجاوزها.'
                        : 'أضف أول قسم من النموذج أعلاه.'
                    }
                  />
                  {fallbackSections.length > 0 ? (
                    <ul className="mt-4 space-y-2 text-sm text-ink-500">
                      {fallbackSections.map((section) => (
                        <li key={section.id} className="rounded-lg border border-dashed border-ink-200 px-3 py-2">
                          {section.title}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : (
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-b border-ink-100 text-xs text-ink-500">
                      <th className="px-4 py-3 text-start font-semibold">الصورة</th>
                      <th className="px-4 py-3 text-start font-semibold">العنوان</th>
                      <th className="px-4 py-3 text-start font-semibold">الترتيب</th>
                      <th className="px-4 py-3 text-start font-semibold">الحالة</th>
                      <th className="px-4 py-3 text-start font-semibold">إجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-100">
                    {pageSections.map((section) => (
                      <tr key={section.id}>
                        <td className="px-4 py-3">
                          {section.imageKey ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={imagekitUrl(section.imageKey, 'w-120')}
                              alt=""
                              className="h-10 w-14 rounded-md object-cover ring-1 ring-ink-100"
                            />
                          ) : (
                            <span className="text-xs text-ink-300">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-semibold text-ink">{section.title}</td>
                        <td className="px-4 py-3 text-ink-500" dir="ltr">
                          {section.sortOrder}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={section.published ? 'success' : 'neutral'}>
                            {section.published ? 'ظاهر' : 'مخفي'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Link
                              href={`/admin/pages?editSection=${section.id}`}
                              className="text-xs font-bold text-primary-600 hover:underline"
                            >
                              تعديل
                            </Link>
                            <form action={deletePageSectionFormAction}>
                              <input type="hidden" name="id" value={section.id} />
                              <input type="hidden" name="page" value={slug} />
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
          </section>
        );
      })}
    </div>
  );
}
