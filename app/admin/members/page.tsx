import { Search } from 'lucide-react';
import { requireAdminAccess } from '@/lib/session';
import { prisma } from '@/lib/db';
import { can, roleLabels } from '@/lib/rbac';
import { changeMemberRoleFormAction, changeMemberStatusFormAction } from '@/actions/admin';
import { Panel } from '@/components/ui/Surface';
import { Badge, statusTone } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { formatDate } from '@/lib/utils';
import { signedFileUrl } from '@/lib/signed-links';
import { tiers, ui } from '@/lib/i18n/ar';
import type { Role } from '@prisma/client';

export const dynamic = 'force-dynamic';

export default async function AdminMembersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const admin = await requireAdminAccess('members:read');
  const { q } = await searchParams;
  const query = q?.trim() ?? '';

  const members = await prisma.member.findMany({
    where: query
      ? {
          OR: [
            { fullName: { contains: query } },
            { email: { contains: query } },
            { membershipNo: { contains: query } },
            { phone: { contains: query } },
          ],
        }
      : undefined,
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      id: true,
      fullName: true,
      email: true,
      membershipNo: true,
      phone: true,
      tier: true,
      role: true,
      accountStatus: true,
      createdAt: true,
      card: { select: { status: true } },
      files: {
        where: { fileType: 'PROFILE_PHOTO', status: 'ACTIVE' },
        orderBy: { uploadedAt: 'desc' },
        take: 1,
        select: { fileKey: true },
      },
    },
  });

  const roles: Role[] = ['MEMBER', 'MEMBERSHIP_ADMIN', 'FINANCE_ADMIN', 'CONTENT_EDITOR', 'VOLUNTEER_ADMIN', 'SUPER_ADMIN'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">الأعضاء</h1>
        <p className="mt-2 text-sm text-ink-500">بحث وتصفية وإدارة حالة العضو. لا تُعرض ملفات الهوية هنا.</p>
      </div>

      <form className="flex gap-2" role="search">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" aria-hidden />
          <Input name="q" defaultValue={query} placeholder="ابحث بالاسم أو البريد أو رقم العضوية" className="pe-10" aria-label="بحث" />
        </div>
        <Button type="submit" variant="secondary">
          بحث
        </Button>
      </form>

      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-xs text-ink-500">
              <th className="px-4 py-3 text-start font-semibold">العضو</th>
              <th className="px-4 py-3 text-start font-semibold">الفئة</th>
              <th className="px-4 py-3 text-start font-semibold">الحالة</th>
              <th className="px-4 py-3 text-start font-semibold">الدور</th>
              <th className="px-4 py-3 text-start font-semibold">التسجيل</th>
              <th className="px-4 py-3 text-start font-semibold">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {members.map((member) => (
              <tr key={member.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {member.files[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={signedFileUrl(member.files[0].fileKey, 'profile-photo', admin.id)}
                        alt={`صورة ${member.fullName}`}
                        className="h-9 w-9 shrink-0 rounded-full border border-line object-cover"
                      />
                    ) : null}
                    <div>
                      <p className="font-semibold text-ink">{member.fullName}</p>
                      <p className="text-xs text-ink-500">{member.membershipNo}</p>
                      <p dir="ltr" className="text-start text-xs text-ink-300">
                        {member.email}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs">{tiers[member.tier]}</td>
                <td className="px-4 py-3">
                  <Badge tone={statusTone(member.accountStatus)}>{ui.status[member.accountStatus]}</Badge>
                </td>
                <td className="px-4 py-3 text-xs">{roleLabels[member.role]}</td>
                <td className="px-4 py-3 text-xs text-ink-500">{formatDate(member.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-2">
                    {can(admin.role, 'members:manage') ? (
                      <form action={changeMemberStatusFormAction}>
                        <input type="hidden" name="memberId" value={member.id} />
                        <input type="hidden" name="action" value={member.accountStatus === 'SUSPENDED' ? 'activate' : 'suspend'} />
                        <button
                          type="submit"
                          className={
                            member.accountStatus === 'SUSPENDED'
                              ? 'rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800'
                              : 'rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-800'
                          }
                        >
                          {member.accountStatus === 'SUSPENDED' ? 'تفعيل' : 'تعليق'}
                        </button>
                      </form>
                    ) : null}

                    {can(admin.role, 'roles:manage') ? (
                      <form action={changeMemberRoleFormAction} className="flex items-center gap-1">
                        <input type="hidden" name="memberId" value={member.id} />
                        <select
                          name="role"
                          defaultValue={member.role}
                          className="rounded-lg border border-ink-200 px-1.5 py-1 text-[11px]"
                          aria-label={`دور ${member.fullName}`}
                        >
                          {roles.map((role) => (
                            <option key={role} value={role}>
                              {roleLabels[role]}
                            </option>
                          ))}
                        </select>
                        <button type="submit" className="rounded-lg border border-ink-200 px-2 py-1 text-[11px] font-semibold">
                          حفظ
                        </button>
                      </form>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {members.length === 0 ? <p className="p-6 text-center text-sm text-ink-500">لا توجد نتائج.</p> : null}
      </Panel>
    </div>
  );
}
