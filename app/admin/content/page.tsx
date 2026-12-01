import Link from 'next/link';
import { requireAdminAccess } from '@/lib/session';
import { prisma } from '@/lib/db';
import { deleteContentFormAction } from '@/actions/admin';
import { Panel, EmptyState } from '@/components/ui/Surface';
import { Badge } from '@/components/ui/Badge';
import { NewsForm, StatementForm, type NewsInitial, type StatementInitial } from '@/components/forms/ContentForms';
import { formatDate } from '@/lib/utils';
import { imagekitUrl } from '@/lib/imagekit';
import { describeDbFailure } from '@/lib/db-errors';
import { DbFailureNotice } from '@/components/admin/DbFailureNotice';

export const dynamic = 'force-dynamic';

function dateInput(value: Date | null): string {
  return value ? value.toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
}

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ editStatement?: string; editNews?: string }>;
}) {
  await requireAdminAccess('content:manage');
  const { editStatement, editNews } = await searchParams;

  let statements: Awaited<ReturnType<typeof prisma.statement.findMany>> = [];
  let news: Awaited<ReturnType<typeof prisma.newsPost.findMany>> = [];
  let statementToEdit: Awaited<ReturnType<typeof prisma.statement.findUnique>> = null;
  let newsToEdit: Awaited<ReturnType<typeof prisma.newsPost.findUnique>> = null;
  let failure: ReturnType<typeof describeDbFailure> | null = null;

  try {
    [statements, news, statementToEdit, newsToEdit] = await Promise.all([
      prisma.statement.findMany({ orderBy: { issuedAt: 'desc' }, take: 50 }),
      prisma.newsPost.findMany({ orderBy: { publishedAt: 'desc' }, take: 50 }),
      editStatement ? prisma.statement.findUnique({ where: { id: editStatement } }) : null,
      editNews ? prisma.newsPost.findUnique({ where: { id: editNews } }) : null,
    ]);
  } catch (error) {
    console.error('[admin/content] reading content failed:', error);
    failure = describeDbFailure(error);
  }

  const statementInitial: StatementInitial | undefined = statementToEdit
    ? {
        id: statementToEdit.id,
        statementNo: statementToEdit.statementNo,
        title: statementToEdit.title,
        slug: statementToEdit.slug,
        content: statementToEdit.content,
        issuedAt: dateInput(statementToEdit.issuedAt),
        coverImage: statementToEdit.coverImage,
        coverUrl: imagekitUrl(statementToEdit.coverImage, 'w-200'),
      }
    : undefined;

  const newsInitial: NewsInitial | undefined = newsToEdit
    ? {
        id: newsToEdit.id,
        title: newsToEdit.title,
        slug: newsToEdit.slug,
        excerpt: newsToEdit.excerpt,
        content: newsToEdit.content,
        type: newsToEdit.type,
        coverImage: newsToEdit.coverImage,
        coverUrl: imagekitUrl(newsToEdit.coverImage, 'w-200'),
      }
    : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">المحتوى</h1>
        <p className="mt-2 text-sm text-ink-500">
          نشر البيانات والأخبار وتعديلها مع صور من ImageKit. يُعقَّم النص قبل الحفظ، والمحتوى المنشور يظهر فوراً في
          الصفحات العامة.
        </p>
      </div>

      {failure ? <DbFailureNotice failure={failure} what="المحتوى" /> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <div id="statement-form">
        <Panel>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">
              {statementInitial ? 'تعديل بيان' : 'بيان جديد'}
            </h2>
            {statementInitial ? (
              <Link href="/admin/content" className="text-xs font-semibold text-primary-600">
                إلغاء التعديل
              </Link>
            ) : null}
          </div>
          <StatementForm key={statementInitial?.id ?? 'new-statement'} initial={statementInitial} />
        </Panel>
        </div>
        <div id="news-form">
        <Panel>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-ink">{newsInitial ? 'تعديل خبر' : 'خبر جديد'}</h2>
            {newsInitial ? (
              <Link href="/admin/content" className="text-xs font-semibold text-primary-600">
                إلغاء التعديل
              </Link>
            ) : null}
          </div>
          <NewsForm key={newsInitial?.id ?? 'new-news'} initial={newsInitial} />
        </Panel>
        </div>
      </div>

      <Panel className="overflow-x-auto p-0">
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="font-heading text-lg font-bold text-ink">البيانات المنشورة</h2>
          <Link href="/statements" className="text-xs font-semibold text-primary-600">
            عرض الصفحة العامة
          </Link>
        </div>
        {statements.length === 0 ? (
          <EmptyState title="لا توجد بيانات بعد" description="انشر أول بيان من النموذج أعلاه." />
        ) : (
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-y border-ink-100 text-xs text-ink-500">
                <th className="px-4 py-3 text-start font-semibold">الصورة</th>
                <th className="px-4 py-3 text-start font-semibold">الرقم</th>
                <th className="px-4 py-3 text-start font-semibold">العنوان</th>
                <th className="px-4 py-3 text-start font-semibold">التاريخ</th>
                <th className="px-4 py-3 text-start font-semibold">الحالة</th>
                <th className="px-4 py-3 text-start font-semibold">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {statements.map((statement) => (
                <tr key={statement.id}>
                  <td className="px-4 py-3">
                    {statement.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={imagekitUrl(statement.coverImage, 'w-120')}
                        alt=""
                        className="h-10 w-14 rounded-md object-cover ring-1 ring-ink-100"
                      />
                    ) : (
                      <span className="text-xs text-ink-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-ink-500" dir="ltr">
                    {statement.statementNo}
                  </td>
                  <td className="px-4 py-3 font-semibold text-ink">{statement.title}</td>
                  <td className="px-4 py-3 text-ink-500">{formatDate(statement.issuedAt)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={statement.publishedAt ? 'success' : 'neutral'}>{statement.publishedAt ? 'منشور' : 'مسودة'}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/admin/content?editStatement=${statement.id}#statement-form`}
                        className="text-xs font-bold text-primary-600 hover:underline"
                      >
                        تعديل
                      </Link>
                      <form action={deleteContentFormAction}>
                        <input type="hidden" name="type" value="statement" />
                        <input type="hidden" name="id" value={statement.id} />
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

      <Panel className="overflow-x-auto p-0">
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="font-heading text-lg font-bold text-ink">الأخبار المنشورة</h2>
          <Link href="/news" className="text-xs font-semibold text-primary-600">
            عرض الصفحة العامة
          </Link>
        </div>
        {news.length === 0 ? (
          <EmptyState title="لا توجد أخبار بعد" description="انشر أول خبر من النموذج أعلاه." />
        ) : (
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-y border-ink-100 text-xs text-ink-500">
                <th className="px-4 py-3 text-start font-semibold">الصورة</th>
                <th className="px-4 py-3 text-start font-semibold">العنوان</th>
                <th className="px-4 py-3 text-start font-semibold">النوع</th>
                <th className="px-4 py-3 text-start font-semibold">النشر</th>
                <th className="px-4 py-3 text-start font-semibold">الحالة</th>
                <th className="px-4 py-3 text-start font-semibold">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {news.map((post) => (
                <tr key={post.id}>
                  <td className="px-4 py-3">
                    {post.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={imagekitUrl(post.coverImage, 'w-120')}
                        alt=""
                        className="h-10 w-14 rounded-md object-cover ring-1 ring-ink-100"
                      />
                    ) : (
                      <span className="text-xs text-ink-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold text-ink">{post.title}</td>
                  <td className="px-4 py-3 text-ink-500">{post.type === 'PRESS_RELEASE' ? 'بيان صحفي' : 'خبر'}</td>
                  <td className="px-4 py-3 text-ink-500">{formatDate(post.publishedAt)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={post.publishedAt ? 'success' : 'neutral'}>{post.publishedAt ? 'منشور' : 'مسودة'}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/admin/content?editNews=${post.id}#news-form`}
                        className="text-xs font-bold text-primary-600 hover:underline"
                      >
                        تعديل
                      </Link>
                      <form action={deleteContentFormAction}>
                        <input type="hidden" name="type" value="news" />
                        <input type="hidden" name="id" value={post.id} />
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
  );
}
