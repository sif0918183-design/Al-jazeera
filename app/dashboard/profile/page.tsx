import type { Metadata } from 'next';
import { requireUser } from '@/lib/session';
import { prisma } from '@/lib/db';
import { ProfileForm } from '@/components/forms/ProfileForm';
import { Panel } from '@/components/ui/Surface';
import { Alert } from '@/components/ui/Alert';
import { formatDate } from '@/lib/utils';
import { tiers } from '@/lib/i18n/ar';

export const metadata: Metadata = { title: 'ملفي الشخصي' };
export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const user = await requireUser('/dashboard/profile');
  const member = await prisma.member.findUnique({ where: { id: user.id } });
  if (!member) return <Alert tone="error">تعذّر تحميل البيانات.</Alert>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">ملفي الشخصي</h1>
        <p className="mt-2 text-sm text-ink-500">يمكنك تعديل بياناتك الأساسية. البريد الإلكتروني ورقم العضوية غير قابلين للتعديل.</p>
      </div>

      <Panel>
        <dl className="mb-6 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-ink-500">رقم العضوية</dt>
            <dd className="mt-1 font-semibold text-ink">{member.membershipNo}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-500">البريد الإلكتروني</dt>
            <dd dir="ltr" className="mt-1 text-start font-semibold text-ink">
              {member.email}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-500">الفئة</dt>
            <dd className="mt-1 font-semibold text-ink">{tiers[member.tier]}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-500">تاريخ الميلاد</dt>
            <dd className="mt-1 font-semibold text-ink">{formatDate(member.birthDate)}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-500">الولاية الأصلية</dt>
            <dd className="mt-1 font-semibold text-ink">{member.originState}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-500">تاريخ التسجيل</dt>
            <dd className="mt-1 font-semibold text-ink">{formatDate(member.createdAt)}</dd>
          </div>
        </dl>

        <ProfileForm
          member={{
            fullName: member.fullName,
            phone: member.phone,
            profession: member.profession,
            currentState: member.currentState,
            interests: member.interests,
          }}
        />
      </Panel>
    </div>
  );
}
