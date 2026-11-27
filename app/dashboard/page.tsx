import Link from 'next/link';
import { CalendarClock, CreditCard, Hash, ShieldCheck, Wallet } from 'lucide-react';
import { requireUser } from '@/lib/session';
import { getDashboardData } from '@/server/services/dashboard';
import { MembershipProgressBar } from '@/components/ui/Progress';
import { Panel } from '@/components/ui/Surface';
import { Badge, statusTone } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { formatDate, formatDateTime, formatSdg } from '@/lib/utils';
import { cardStatus, tiers, ui } from '@/lib/i18n/ar';

export const dynamic = 'force-dynamic';

export default async function DashboardHomePage() {
  const user = await requireUser();
  const data = await getDashboardData(user.id);
  if (!data) return <Alert tone="error">تعذّر تحميل بيانات العضوية.</Alert>;

  const { member, plan, progress } = data;
  const latestPayment = member.payments[0];
  const unread = member.notifications.filter((notification) => !notification.readAt).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-ink-500">لوحة العضو</p>
          <h1 className="text-2xl">أهلاً، {member.fullName.split(' ')[0]}</h1>
        </div>
        <Badge tone={member.accountStatus === 'ACTIVE' ? 'success' : 'warning'}>{ui.status[member.accountStatus]}</Badge>
      </div>

      <MembershipProgressBar progress={progress} />

      {progress.nextAction ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary-100 bg-primary-50 px-5 py-4">
          <p className="text-sm font-semibold text-primary-800">{progress.overall}</p>
          <ButtonLink href={progress.nextAction.href} size="sm">
            {progress.nextAction.label}
          </ButtonLink>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <Panel className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <Hash className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="text-xs text-ink-500">رقم العضوية</p>
            <p className="font-heading font-bold text-ink">{member.membershipNo}</p>
          </div>
        </Panel>
        <Panel className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
            <ShieldCheck className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="text-xs text-ink-500">الفئة الحالية</p>
            <p className="font-heading font-bold text-ink">{tiers[member.tier]}</p>
          </div>
        </Panel>
        <Panel className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-muted text-ink-700">
            <CalendarClock className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="text-xs text-ink-500">انتهاء الاشتراك</p>
            <p className="font-heading font-bold text-ink">{member.tierExpiresAt ? formatDate(member.tierExpiresAt) : '—'}</p>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg">أحدث المدفوعات</h2>
            <Link href="/dashboard/payment" className="text-xs font-semibold text-primary-600">
              كل المدفوعات
            </Link>
          </div>
          {member.payments.length === 0 ? (
            <p className="rounded-xl bg-surface-muted/60 p-4 text-sm text-ink-500">{ui.dashboard.noPayments}</p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {member.payments.slice(0, 4).map((payment) => (
                <li key={payment.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-semibold text-ink">{tiers[payment.tier]}</p>
                    <p className="text-xs text-ink-500">{formatDateTime(payment.createdAt)}</p>
                  </div>
                  <div className="text-end">
                    <p className="font-semibold text-ink">{formatSdg(payment.transferAmount)}</p>
                    <Badge tone={statusTone(payment.status)}>{ui.status[payment.status]}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {latestPayment?.status === 'REJECTED' ? (
            <Alert tone="error" className="mt-4">
              رُفض آخر إشعار دفع: {latestPayment.reviewNote ?? 'بدون سبب محدد'}
            </Alert>
          ) : null}
        </Panel>

        <Panel>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg">الإشعارات</h2>
            <Link href="/dashboard/notifications" className="text-xs font-semibold text-primary-600">
              عرض الكل {unread > 0 ? `(${unread} جديد)` : ''}
            </Link>
          </div>
          {member.notifications.length === 0 ? (
            <p className="rounded-xl bg-surface-muted/60 p-4 text-sm text-ink-500">{ui.dashboard.noNotifications}</p>
          ) : (
            <ul className="space-y-3">
              {member.notifications.map((notification) => (
                <li key={notification.id} className="rounded-xl border border-ink-100 bg-surface/50 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">{notification.title}</p>
                    {!notification.readAt ? <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary-500" aria-label="غير مقروء" /> : null}
                  </div>
                  <p className="mt-1 text-xs leading-6 text-ink-500">{notification.body}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/dashboard/payment" className="rounded-2xl border border-ink-100 bg-white p-5 shadow-soft transition hover:border-primary-200">
          <Wallet className="h-5 w-5 text-primary-600" aria-hidden />
          <p className="mt-3 font-heading font-bold text-ink">رفع إشعار دفع</p>
          <p className="mt-1 text-xs leading-6 text-ink-500">حوّل المبلغ ثم ارفع الإشعار ليُراجع مالياً.</p>
        </Link>
        <Link href="/dashboard/identity" className="rounded-2xl border border-ink-100 bg-white p-5 shadow-soft transition hover:border-primary-200">
          <ShieldCheck className="h-5 w-5 text-primary-600" aria-hidden />
          <p className="mt-3 font-heading font-bold text-ink">التحقق من الهوية</p>
          <p className="mt-1 text-xs leading-6 text-ink-500">مطلوب لإصدار البطاقة الإلكترونية.</p>
        </Link>
        <Link href="/dashboard/card" className="rounded-2xl border border-ink-100 bg-white p-5 shadow-soft transition hover:border-primary-200">
          <CreditCard className="h-5 w-5 text-primary-600" aria-hidden />
          <p className="mt-3 font-heading font-bold text-ink">بطاقتي</p>
          <p className="mt-1 text-xs leading-6 text-ink-500">
            {member.card ? `الحالة: ${cardStatus[member.card.status]}` : 'تُصدر بعد اعتماد الهوية.'}
          </p>
        </Link>
      </div>

      {plan ? (
        <p className="text-xs leading-6 text-ink-500">
          فئة {plan.nameAr}: {formatSdg(plan.priceSdg)} — المدة {plan.durationDays ? `${plan.durationDays} يوماً` : 'غير محددة'}.
          الدفع لا يمنح أي صلاحيات سياسية.
        </p>
      ) : null}
    </div>
  );
}
