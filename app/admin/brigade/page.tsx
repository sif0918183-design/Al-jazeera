import { headers } from 'next/headers';
import { MessageCircle, Shield, UserCheck, Users } from 'lucide-react';
import { requireAdminAccess } from '@/lib/session';
import { recordAudit, requestMeta } from '@/lib/audit';
import { listBrigadeRegistrations } from '@/server/services/brigade';
import {
  BRIGADE_FIELD_LABELS,
  BRIGADE_FIELD_ORDER,
  brigadeStatusLabel,
  formatBrigadeRecord,
  formatBrigadeRecords,
  whatsappHref,
} from '@/lib/brigade-data';
import { formatDateTime } from '@/lib/utils';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { CopyButton } from '@/components/ui/CopyButton';
import { EmptyState, Panel } from '@/components/ui/Surface';

export const dynamic = 'force-dynamic';

export default async function AdminBrigadePage() {
  const admin = await requireAdminAccess('brigade:read');
  const records = await listBrigadeRegistrations();
  const meta = requestMeta(await headers());

  await recordAudit({
    actorId: admin.id,
    actorRole: admin.role,
    action: 'brigade.registrations.view',
    targetType: 'BrigadeRegistration',
    targetId: 'list',
    details: { count: records.length, decryptErrors: records.filter((record) => record.decryptError).length },
    ip: meta.ip,
    userAgent: meta.userAgent,
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 6);
  const todayCount = records.filter((record) => record.createdAt >= today).length;
  const weekCount = records.filter((record) => record.createdAt >= weekAgo).length;
  const allText = formatBrigadeRecords(records);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary-600" aria-hidden />
            <h1 className="text-2xl">لواء خالد بن الوليد</h1>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-ink-500">
            تسجيلات الانضمام العامة. البيانات معروضة بعد فك التشفير لمسؤولي العضوية، وكل فتح لهذه الصفحة يُسجَّل
            في سجل التدقيق.
          </p>
        </div>
        {records.length > 0 ? (
          <CopyButton value={allText} label={`نسخ بيانات جميع المسجلين (${records.length})`} />
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Panel className="flex items-center gap-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <Users className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="font-heading text-2xl font-extrabold text-ink">{records.length}</p>
            <p className="text-xs text-ink-500">إجمالي المسجلين</p>
          </div>
        </Panel>
        <Panel className="flex items-center gap-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <UserCheck className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="font-heading text-2xl font-extrabold text-ink">{todayCount}</p>
            <p className="text-xs text-ink-500">تسجيلات اليوم</p>
          </div>
        </Panel>
        <Panel className="flex items-center gap-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-50 text-accent-600">
            <Shield className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="font-heading text-2xl font-extrabold text-ink">{weekCount}</p>
            <p className="text-xs text-ink-500">آخر 7 أيام</p>
          </div>
        </Panel>
      </div>

      {records.length === 0 ? (
        <EmptyState
          title="لا توجد تسجيلات بعد"
          description="ستظهر هنا بيانات من يسجّل في استمارة لواء خالد بن الوليد."
        />
      ) : (
        <div className="space-y-4">
          {records.map((record) => {
            const data = record.data;
            const wa = whatsappHref(data?.whatsapp);
            return (
              <Panel key={record.id}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-ink">
                        {data?.fullName || 'بيانات غير قابلة للعرض'}
                      </h2>
                      <Badge tone="info">{brigadeStatusLabel(record.status)}</Badge>
                    </div>
                    <p dir="ltr" className="mt-1 text-start font-mono text-xs text-ink-500">
                      {record.reference}
                    </p>
                  </div>
                  <CopyButton value={formatBrigadeRecord(record)} label="نسخ بيانات الفرد" />
                </div>

                {record.decryptError || !data ? (
                  <Alert tone="error" className="mt-4">
                    تعذّر فك تشفير هذه الاستمارة. تحقّق من مفتاح التشفير أو راجع سجل الخادم.
                  </Alert>
                ) : (
                  <>
                    <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                      {BRIGADE_FIELD_ORDER.map((key) => {
                        if (key === 'phone' || key === 'whatsapp') return null;
                        const value = data[key];
                        if (value === undefined || value === null || String(value).trim() === '') return null;
                        return (
                          <div key={key} className="rounded-xl bg-surface-muted/50 p-3">
                            <dt className="text-xs text-ink-500">{BRIGADE_FIELD_LABELS[key]}</dt>
                            <dd
                              className="mt-1 font-semibold text-ink"
                              dir={key === 'birthDate' ? 'ltr' : undefined}
                            >
                              {String(value)}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>

                    <div className="mt-4 flex flex-col gap-3 rounded-xl border border-ink-100 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-4">
                        <p>
                          <span className="text-ink-500">الاتصال: </span>
                          <span dir="ltr" className="font-semibold text-ink">
                            {data.phone || '—'}
                          </span>
                        </p>
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="text-ink-500">واتساب: </span>
                          <span dir="ltr" className="font-semibold text-ink">
                            {data.whatsapp || '—'}
                          </span>
                          {wa ? (
                            <a
                              href={wa}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              <MessageCircle className="h-3.5 w-3.5" aria-hidden />
                              فتح واتساب
                            </a>
                          ) : null}
                        </p>
                      </div>
                      <p className="text-xs text-ink-500">
                        التسجيل: {formatDateTime(record.createdAt)} — الموافقة:{' '}
                        {formatDateTime(record.consentAt)}
                      </p>
                    </div>
                  </>
                )}
              </Panel>
            );
          })}
        </div>
      )}
    </div>
  );
}
