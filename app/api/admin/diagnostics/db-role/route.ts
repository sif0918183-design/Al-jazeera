import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAdminAccess } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type DbRoleDiagnostic = {
  connectionRole: string;
  sessionRole: string;
  isSuperuser: boolean;
  bypassesRls: boolean;
  rowSecuritySetting: string;
  publicTables: Array<{
    table: string;
    owner: string;
    rlsEnabled: boolean;
    forceRls: boolean;
    connectionRoleOwnsTable: boolean;
  }>;
};

/**
 * Read-only diagnostic for the effective Prisma connection role.
 * Restricted to SUPER_ADMIN through the existing settings permission and 2FA gate.
 * Never returns connection strings, credentials, or application records.
 */
export async function GET() {
  await requireAdminAccess('settings:manage');

  try {
    const [diagnostic] = await prisma.$queryRaw<DbRoleDiagnostic[]>`
      SELECT
        current_user::text AS "connectionRole",
        session_user::text AS "sessionRole",
        role_info.rolsuper AS "isSuperuser",
        role_info.rolbypassrls AS "bypassesRls",
        current_setting('row_security') AS "rowSecuritySetting",
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'table', c.relname,
                'owner', pg_get_userbyid(c.relowner),
                'rlsEnabled', c.relrowsecurity,
                'forceRls', c.relforcerowsecurity,
                'connectionRoleOwnsTable',
                  c.relowner = (SELECT oid FROM pg_roles WHERE rolname = current_user)
              )
              ORDER BY c.relname
            )
            FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = 'public'
              AND c.relkind IN ('r', 'p')
          ),
          '[]'::json
        ) AS "publicTables"
      FROM pg_roles role_info
      WHERE role_info.rolname = current_user
    `;

    if (!diagnostic) {
      return NextResponse.json(
        { error: 'Unable to identify the database connection role.' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    return NextResponse.json(
      { status: 'ok', diagnostic },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } },
    );
  } catch {
    return NextResponse.json(
      { error: 'Database role diagnostic is unavailable.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}