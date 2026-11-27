import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/session';
import { prisma } from '@/lib/db';
import { recordAudit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });

  const member = await prisma.member.findUnique({
    where: { id: user.id },
    select: {
      membershipNo: true,
      fullName: true,
      email: true,
      phone: true,
      nationality: true,
      birthDate: true,
      currentState: true,
      originState: true,
      profession: true,
      interests: true,
      tier: true,
      tierExpiresAt: true,
      accountStatus: true,
      createdAt: true,
      payments: {
        select: {
          id: true,
          tier: true,
          expectedAmount: true,
          transferAmount: true,
          currency: true,
          transferDate: true,
          referenceNo: true,
          status: true,
          createdAt: true,
        },
      },
      verification: { select: { idType: true, fullNameOnId: true, status: true, createdAt: true } },
      card: { select: { cardNumber: true, status: true, issuedAt: true, expiresAt: true } },
      volunteer: { select: { committee: true, status: true, createdAt: true } },
    },
  });

  if (!member) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  await recordAudit({
    actorId: user.id,
    actorRole: user.role,
    action: 'DATA_EXPORTED',
    targetType: 'Member',
    targetId: user.id,
    details: {},
  });

  return new NextResponse(JSON.stringify({ exportedAt: new Date().toISOString(), member }, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="tahrir-aljazira-${member.membershipNo}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
