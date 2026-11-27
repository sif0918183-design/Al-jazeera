import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/session';
import { can } from '@/lib/rbac';
import { verifyFileToken } from '@/lib/signed-links';
import { getObject } from '@/lib/storage';
import { decryptBuffer } from '@/lib/crypto';
import { recordAudit, requestMeta } from '@/lib/audit';
import { detectFileType } from '@/lib/files';

export const dynamic = 'force-dynamic';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const token = new URL(request.url).searchParams.get('token');
  if (!token) return NextResponse.json({ error: 'MISSING_TOKEN' }, { status: 400 });

  const payload = verifyFileToken(token);
  if (!payload) return NextResponse.json({ error: 'INVALID_TOKEN' }, { status: 403 });

  const key = Buffer.from(id, 'base64url').toString('utf8');
  if (key !== payload.key) return NextResponse.json({ error: 'TOKEN_MISMATCH' }, { status: 403 });

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });

  const allowed =
    payload.purpose === 'identity-photo' || payload.purpose === 'identity-document'
      ? can(user.role, 'identity:review')
      : payload.purpose === 'receipt'
        ? can(user.role, 'payments:review')
        : can(user.role, 'cards:manage');

  if (!allowed) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });

  let stored: Buffer;
  try {
    stored = await getObject(key);
  } catch {
    return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  }

  let body: Buffer;
  try {
    body = decryptBuffer(stored);
  } catch {
    return NextResponse.json({ error: 'DECRYPT_FAILED' }, { status: 500 });
  }

  if (payload.purpose.startsWith('identity')) {
    await recordAudit({
      actorId: user.id,
      actorRole: user.role,
      action: 'ID_VIEWED',
      targetType: 'StorageObject',
      targetId: key,
      details: { purpose: payload.purpose },
      ...requestMeta(request.headers),
    });
  }

  const type = detectFileType(body) ?? 'application/octet-stream';
  return new NextResponse(new Uint8Array(body), {
    headers: {
      'Content-Type': type,
      'Content-Disposition': 'inline',
      'Cache-Control': 'no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
