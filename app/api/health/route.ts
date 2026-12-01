import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { flags } from '@/lib/env';

export const dynamic = 'force-dynamic';

type SchemaState = { state: 'unconfigured' | 'ready' | 'outdated' | 'unreachable'; missing: string[] };

const REQUIRED_COLUMNS = [
  { table: 'Statement', column: 'coverImage' },
  { table: 'NewsPost', column: 'coverImage' },
] as const;

async function checkSchema(): Promise<SchemaState> {
  if (!flags.database) return { state: 'unconfigured', missing: [] };

  try {
    const tables = await prisma.$queryRaw<{ name: string; present: boolean }[]>`
      select 'Page' as name, to_regclass('public."Page"') is not null as present
      union all select 'PageSection', to_regclass('public."PageSection"') is not null
      union all select 'Job', to_regclass('public."Job"') is not null
    `;

    const columns = await prisma.$queryRaw<{ name: string }[]>`
      select table_name || '.' || column_name as name
      from information_schema.columns
      where table_schema = 'public'
        and table_name in ('Statement', 'NewsPost')
        and column_name = 'coverImage'
    `;

    const present = new Set(columns.map((row) => row.name));
    const missing = [
      ...tables.filter((row) => !row.present).map((row) => row.name),
      ...REQUIRED_COLUMNS.filter(({ table, column }) => !present.has(`${table}.${column}`)).map(
        ({ table, column }) => `${table}.${column}`,
      ),
    ];

    return { state: missing.length > 0 ? 'outdated' : 'ready', missing };
  } catch {
    return { state: 'unreachable', missing: [] };
  }
}

export async function GET() {
  const schema = await checkSchema();

  return NextResponse.json({
    status: schema.state === 'unreachable' ? 'degraded' : 'ok',
    database: flags.database ? 'configured' : 'missing',
    schema,
    storage: flags.storage ? 'configured' : 'local',
    email: flags.email ? 'configured' : 'console',
    encryption: flags.encryption ? 'enabled' : 'disabled',
    timestamp: new Date().toISOString(),
  });
}
