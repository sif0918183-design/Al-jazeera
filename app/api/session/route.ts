import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/session';
import { isAdminRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return NextResponse.json(null, { headers: { 'Cache-Control': 'no-store' } });
  return NextResponse.json(
    { name: user.name, isAdmin: isAdminRole(user.role) },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
