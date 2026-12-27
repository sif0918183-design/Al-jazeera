import { CreditCard } from 'lucide-react';
import { requireAdminAccess } from '@/lib/session';
import { prisma } from '@/lib/db';
import { issueCardAction, revokeCardFormAction } from '@/actions/admin';
import { Panel, EmptyState } from '@/components/ui/Surface';
import { Badge, statusTone } from '@/components/ui/Badge';
import { ReviewForm } from '@/components/forms/ReviewForm';
import { formatDate } from '@/lib/utils';
import { cardStatus, tiers } from '@/lib/i18n/ar';

export const dynamic = 'force-dynamic';

export default async function AdminCardsPage() {
  await requireAdminAccess('cards:manage');

  const [cards, eligible] = await Promise.all([
    prisma.membershipCard.findMany({
      orderBy: { issuedAt: 'desc' },
      take: 100,
      include: { member: { select: { fullName: true, membershipNo: true, tier: true } } },
    }),
    prisma.member.findMany({
      where: {
        accountStatus: 'ACTIVE',
        verification: { status: 'APPROVED' },
        AND: [
          {
            OR: [
              { tier: { not: 'SUPPORTER' } },
              { tier: 'SUPPORTER', payments: { some: { purpose: 'CARD', status: 'APPROVED', expectedAmount: 50_000 } } },
            ],
          },
          { OR: [{ card: null }, { card: { status: { not: 'ACTIVE' } } }] },
        ],
      },
      take: 50,
      select: { id: true, fullName: true, membershipNo: true, tier: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">البطاقات</h1>
        <p className="mt-2 text-sm text-ink-500">إصدار البطاقات وإلغاؤها بعد اكتمال شروط الفئة واعتماد رسم البطاقة للعضو العام.</p>
      </div>

      {eligible.length > 0 ? (
        <Panel>
          <h2 className="mb-3 flex items-center gap-2 text-lg">
            <CreditCard className="h-5 w-5 text-primary-600" aria-hidden />
            أعضاء مؤهلون بدون بطاقة نشطة
          </h2>
          <ul className="divide-y divide-ink-100">
            {eligible.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-semibold text-ink">{member.fullName}</p>
                  <p className="text-xs text-ink-500">
                    {member.membershipNo} — {tiers[member.tier]}
                  </p>
                </div>
                <div className="w-full sm:w-64">
                  <ReviewForm action={issueCardAction} idName="memberId" id={member.id} compact />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      <Panel>
        <h2 className="mb-3 text-lg">البطاقات الصادرة</h2>
        {cards.length === 0 ? (
          <EmptyState title="لا توجد بطاقات صادرة" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-xs text-ink-500">
                  <th className="py-2 text-start font-semibold">العضو</th>
                  <th className="py-2 text-start font-semibold">الفئة</th>
                  <th className="py-2 text-start font-semibold">الإصدار</th>
                  <th className="py-2 text-start font-semibold">الانتهاء</th>
                  <th className="py-2 text-start font-semibold">الحالة</th>
                  <th className="py-2 text-start font-semibold">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {cards.map((card) => (
                  <tr key={card.id}>
                    <td className="py-3">
                      <p className="font-semibold text-ink">{card.member.fullName}</p>
                      <p className="text-xs text-ink-500">{card.cardNumber}</p>
                    </td>
                    <td className="py-3 text-xs">{tiers[card.member.tier]}</td>
                    <td className="py-3 text-xs text-ink-500">{formatDate(card.issuedAt)}</td>
                    <td className="py-3 text-xs text-ink-500">{formatDate(card.expiresAt)}</td>
                    <td className="py-3">
                      <Badge tone={statusTone(card.status)}>{cardStatus[card.status]}</Badge>
                    </td>
                    <td className="py-3">
                      {card.status === 'ACTIVE' ? (
                        <form action={revokeCardFormAction}>
                          <input type="hidden" name="cardId" value={card.id} />
                          <button
                            type="submit"
                            className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-800 hover:bg-red-100"
                          >
                            إلغاء
                          </button>
                        </form>
                      ) : (
                        <span className="text-xs text-ink-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
