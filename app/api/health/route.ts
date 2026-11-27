import { NextResponse } from 'next/server';
import { flags } from '@/lib/env';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    database: flags.database ? 'configured' : 'missing',
    storage: flags.storage ? 'configured' : 'local',
    email: flags.email ? 'configured' : 'console',
    encryption: flags.encryption ? 'enabled' : 'disabled',
    timestamp: new Date().toISOString(),
  });
}
