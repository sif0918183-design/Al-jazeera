import { requireAdminAccess } from '@/lib/session';
import { prisma } from '@/lib/db';
import { reviewVolunteerAction } from '@/actions/volunteer';
import { Panel, EmptyState } from '@/components/ui/Surface';
import { Badge, statusTone } from '@/components/ui/Badge';
import { ReviewForm } from '@/components/forms/ReviewForm';
import { formatDate } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const statusLabels: Record<string, string> = {
  UNDER_REVIEW: 'قيد المراجعة',
  APPROVED: 'معتمد',
  REJECTED: 'مرفوض',
};

export default async function AdminVolunteersPage() {
  await requireAdminAccess('volunteers:review');

  const applications = await prisma.volunteerApplication.findMany({
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    take: 100,
    include: { member: { select: { fullName: true, email: true, membershipNo: true, phone: true } } },
  });

  const pending = applications.filter((application) => application.status === 'UNDER_REVIEW');
  const reviewed = applications.filter((application) => application.status !== 'UNDER_REVIEW');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">التطوع</h1>
        <p className="mt-2 text-sm text-ink-500">
          مراجعة طلبات التطوع واعتمادها أو رفضها. يُبلَّغ العضو تلقائياً بالقرار.
        </p>
      </div>

      {pending.length === 0 ? (
        <EmptyState title="لا توجد طلبات بانتظار المراجعة" description="ستظهر الطلبات الجديدة هنا تلقائياً." />
      ) : (
        <div className="space-y-4">
          {pending.map((application) => (
            <Panel key={application.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-heading text-lg font-bold text-ink">{application.member.fullName}</p>
                  <p className="text-xs text-ink-500">
                    {application.member.membershipNo} — {application.member.email}
                  </p>
                </div>
                <Badge tone="warning">قيد المراجعة</Badge>
              </div>

              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold text-ink-500">اللجنة المفضّلة</dt>
                  <dd className="mt-1 text-ink">{application.committee}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-ink-500">تاريخ الطلب</dt>
                  <dd className="mt-1 text-ink">{formatDate(application.createdAt)}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-semibold text-ink-500">المهارات</dt>
                  <dd className="mt-1 text-ink">{application.skills.length ? application.skills.join('، ') : '—'}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-semibold text-ink-500">الدافع</dt>
                  <dd className="mt-1 whitespace-pre-line leading-7 text-ink">{application.motivation}</dd>
                </div>
              </dl>

              <div className="mt-4 border-t border-ink-100 pt-4">
                <ReviewForm action={reviewVolunteerAction} idName="applicationId" id={application.id} requireReason compact />
              </div>
            </Panel>
          ))}
        </div>
      )}

      <Panel className="overflow-x-auto p-0">
        <h2 className="px-4 py-3 font-heading text-lg font-bold text-ink">الطلبات المكتملة</h2>
        {reviewed.length === 0 ? (
          <EmptyState title="لا توجد طلبات مكتملة" description="ستظهر هنا الطلبات التي تم اعتمادها أو رفضها." />
        ) : (
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-y border-ink-100 text-xs text-ink-500">
                <th className="px-4 py-3 text-start font-semibold">المتطوع</th>
                <th className="px-4 py-3 text-start font-semibold">اللجنة</th>
                <th className="px-4 py-3 text-start font-semibold">التاريخ</th>
                <th className="px-4 py-3 text-start font-semibold">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {reviewed.map((application) => (
                <tr key={application.id}>
                  <td className="px-4 py-3 font-semibold text-ink">{application.member.fullName}</td>
                  <td className="px-4 py-3 text-ink-500">{application.committee}</td>
                  <td className="px-4 py-3 text-ink-500">{formatDate(application.createdAt)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={statusTone(application.status)}>{statusLabels[application.status]}</Badge>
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
