import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/session';
import { can } from '@/lib/rbac';
import { prisma } from '@/lib/db';
import { cardRenderInput, cardVerifyUrl, renderCardAssets } from '@/server/services/card';
import { recordAudit, requestMeta } from '@/lib/audit';
import { getObject } from '@/lib/storage';
import { decryptBuffer } from '@/lib/crypto';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const format = new URL(request.url).searchParams.get('format') === 'pdf' ? 'pdf' : 'png';

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });

  const card = await prisma.membershipCard.findUnique({
    where: { id },
    include: { member: { select: { id: true, fullName: true, membershipNo: true, tier: true } } },
  });
  if (!card) return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });

  const isOwner = card.memberId === user.id;
  if (!isOwner && !can(user.role, 'cards:manage')) {
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  }

  if (isOwner) {
    await recordAudit({
      actorId: user.id,
      actorRole: user.role,
      action: 'CARD_DOWNLOADED',
      targetType: 'MembershipCard',
      targetId: card.id,
      details: { format },
      ...requestMeta(request.headers),
    });
  }

  let body: Buffer | null = null;
  const storedKey = format === 'pdf' ? card.pdfKey : card.pngKey;
  if (storedKey) {
    try {
      body = decryptBuffer(await getObject(storedKey));
    } catch {
      body = null;
    }
  }

  if (!body) {
    const assets = await renderCardAssets(
      cardRenderInput(card, {
        fullName: card.member.fullName,
        membershipNo: card.member.membershipNo,
        tier: card.member.tier,
      }),
    );
    body = format === 'pdf' ? assets.pdf : assets.png;
  }

  const filename = `tahrir-aljazira-${card.cardNumber}.${format}`;
  return new NextResponse(new Uint8Array(body), {
    headers: {
      'Content-Type': format === 'pdf' ? 'application/pdf' : 'image/png',
      'Content-Disposition': `inline; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Card-Verify-Url': cardVerifyUrl(card.verifyCode),
    },
  });
}
