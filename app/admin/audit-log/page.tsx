import Link from 'next/link';
import { Search } from 'lucide-react';
import { requireAdminAccess } from '@/lib/session';
import { prisma } from '@/lib/db';
import { roleLabels } from '@/lib/rbac';
import { Panel, EmptyState } from '@/components/ui/Surface';
import { Input } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { formatDateTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 50;

export default async function AdminAuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireAdminAccess('audit:read');
  const { q, page } = await searchParams;
  const query = q?.trim() ?? '';
  const currentPage = Math.max(1, Number(page ?? '1') || 1);

  const where = query
    ? {
        OR: [
          { action: { contains: query } },
          { targetType: { contains: query } },
          { targetId: { contains: query } },
          { actorId: { contains: query } },
        ],
      }
    : undefined;

  const [entries, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.auditLog.count({ where }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">سجل التدقيق</h1>
        <p className="mt-2 text-sm text-ink-500">
          كل تغيير على العضوية أو الدفع أو المحتوى يُسجَّل هنا مع الفاعل والهدف. لا تُعرض بيانات الهوية الحساسة.
        </p>
      </div>

      <form className="flex gap-2" role="search">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" aria-hidden />
          <Input name="q" defaultValue={query} placeholder="ابحث بنوع الإجراء أو الهدف" className="pe-10" aria-label="بحث" />
        </div>
        <Button type="submit" variant="secondary">
          بحث
        </Button>
      </form>

      <Panel className="overflow-x-auto p-0">
        {entries.length === 0 ? (
          <EmptyState title="لا توجد سجلات" description="ستظهر الإجراءات الإدارية هنا فور تنفيذها." />
        ) : (
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-ink-100 text-xs text-ink-500">
                <th className="px-4 py-3 text-start font-semibold">التاريخ</th>
                <th className="px-4 py-3 text-start font-semibold">الإجراء</th>
                <th className="px-4 py-3 text-start font-semibold">الفاعل</th>
                <th className="px-4 py-3 text-start font-semibold">الهدف</th>
                <th className="px-4 py-3 text-start font-semibold">التفاصيل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-ink-500">{formatDateTime(entry.createdAt)}</td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-ink" dir="ltr">
                    {entry.action}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-500">
                    {roleLabels[entry.actorRole]}
                    <span className="mt-0.5 block font-mono text-[10px] text-ink-300" dir="ltr">
                      {entry.actorId.slice(0, 10)}…
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-500">
                    {entry.targetType}
                    <span className="mt-0.5 block font-mono text-[10px] text-ink-300" dir="ltr">
                      {entry.targetId.slice(0, 10)}…
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <code className="block max-w-[280px] truncate text-[11px] text-ink-400" dir="ltr" title={JSON.stringify(entry.details)}>
                      {JSON.stringify(entry.details)}
                    </code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      {pages > 1 ? (
        <nav className="flex items-center justify-between text-sm" aria-label="ترقيم الصفحات">
          <Link
            href={`/admin/audit-log?${new URLSearchParams({ ...(query ? { q: query } : {}), page: String(Math.max(1, currentPage - 1)) })}`}
            className={currentPage === 1 ? 'pointer-events-none text-ink-300' : 'font-semibold text-primary-600'}
          >
            السابق
          </Link>
          <span className="text-xs text-ink-500">
            صفحة {currentPage} من {pages}
          </span>
          <Link
            href={`/admin/audit-log?${new URLSearchParams({ ...(query ? { q: query } : {}), page: String(Math.min(pages, currentPage + 1)) })}`}
            className={currentPage === pages ? 'pointer-events-none text-ink-300' : 'font-semibold text-primary-600'}
          >
            التالي
          </Link>
        </nav>
      ) : null}
    </div>
  );
}
