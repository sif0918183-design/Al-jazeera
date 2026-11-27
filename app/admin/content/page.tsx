import Link from 'next/link';
import { requireAdminAccess } from '@/lib/session';
import { prisma } from '@/lib/db';
import { deleteContentFormAction } from '@/actions/admin';
import { Panel, EmptyState } from '@/components/ui/Surface';
import { Badge } from '@/components/ui/Badge';
import { NewsForm, StatementForm } from '@/components/forms/ContentForms';
import { formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function AdminContentPage() {
  await requireAdminAccess('content:manage');

  const [statements, news] = await Promise.all([
    prisma.statement.findMany({ orderBy: { issuedAt: 'desc' }, take: 50 }),
    prisma.newsPost.findMany({ orderBy: { publishedAt: 'desc' }, take: 50 }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">المحتوى</h1>
        <p className="mt-2 text-sm text-ink-500">
          نشر البيانات والأخبار. يُعقَّم النص قبل الحفظ، والمحتوى المنشور يظهر فوراً في الصفحات العامة.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-4 font-heading text-lg font-bold text-ink">بيان جديد</h2>
          <StatementForm />
        </Panel>
        <Panel>
          <h2 className="mb-4 font-heading text-lg font-bold text-ink">خبر جديد</h2>
          <NewsForm />
        </Panel>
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
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-y border-ink-100 text-xs text-ink-500">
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
                  <td className="px-4 py-3 font-mono text-xs text-ink-500" dir="ltr">
                    {statement.statementNo}
                  </td>
                  <td className="px-4 py-3 font-semibold text-ink">{statement.title}</td>
                  <td className="px-4 py-3 text-ink-500">{formatDate(statement.issuedAt)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={statement.publishedAt ? 'success' : 'neutral'}>{statement.publishedAt ? 'منشور' : 'مسودة'}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <form action={deleteContentFormAction}>
                      <input type="hidden" name="type" value="statement" />
                      <input type="hidden" name="id" value={statement.id} />
                      <button type="submit" className="text-xs font-bold text-red-700 hover:underline">
                        حذف
                      </button>
                    </form>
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
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-y border-ink-100 text-xs text-ink-500">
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
                  <td className="px-4 py-3 font-semibold text-ink">{post.title}</td>
                  <td className="px-4 py-3 text-ink-500">{post.type === 'PRESS_RELEASE' ? 'بيان صحفي' : 'خبر'}</td>
                  <td className="px-4 py-3 text-ink-500">{formatDate(post.publishedAt)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={post.publishedAt ? 'success' : 'neutral'}>{post.publishedAt ? 'منشور' : 'مسودة'}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <form action={deleteContentFormAction}>
                      <input type="hidden" name="type" value="news" />
                      <input type="hidden" name="id" value={post.id} />
                      <button type="submit" className="text-xs font-bold text-red-700 hover:underline">
                        حذف
                      </button>
                    </form>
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
