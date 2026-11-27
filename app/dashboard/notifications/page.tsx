import type { Metadata } from 'next';
import { requireUser } from '@/lib/session';
import { prisma } from '@/lib/db';
import { markNotificationsReadAction } from '@/actions/membership';
import { Panel } from '@/components/ui/Surface';
import { formatDateTime } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

export const metadata: Metadata = { title: 'الإشعارات' };
export const dynamic = 'force-dynamic';

export default async function NotificationsPage() {
  const user = await requireUser('/dashboard/notifications');
  const notifications = await prisma.notification.findMany({
    where: { memberId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  const unread = notifications.filter((notification) => !notification.readAt).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl">الإشعارات</h1>
          <p className="mt-2 text-sm text-ink-500">{unread > 0 ? `لديك ${unread} إشعار غير مقروء.` : 'كل الإشعارات مقروءة.'}</p>
        </div>
        {unread > 0 ? (
          <form action={markNotificationsReadAction}>
            <Button type="submit" variant="outline" size="sm">
              تحديد الكل كمقروء
            </Button>
          </form>
        ) : null}
      </div>

      {notifications.length === 0 ? (
        <Panel className="text-center text-sm text-ink-500">لا توجد إشعارات.</Panel>
      ) : (
        <ul className="space-y-3">
          {notifications.map((notification) => (
            <li
              key={notification.id}
              className={
                notification.readAt
                  ? 'rounded-2xl border border-ink-100 bg-white p-4'
                  : 'rounded-2xl border border-primary-200 bg-primary-50/50 p-4'
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-heading font-bold text-ink">{notification.title}</p>
                <time className="text-xs text-ink-500" dateTime={notification.createdAt.toISOString()}>
                  {formatDateTime(notification.createdAt)}
                </time>
              </div>
              <p className="mt-2 text-sm leading-7 text-ink-700">{notification.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
