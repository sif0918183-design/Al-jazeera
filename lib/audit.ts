import type { Role } from '@prisma/client';
import { prisma } from './db';

type AuditInput = {
  actorId: string;
  actorRole: Role | string;
  action: string;
  targetType: string;
  targetId: string;
  details?: Record<string, unknown>;
  ip?: string | null;
  userAgent?: string | null;
};

export async function recordAudit(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId,
        actorRole: input.actorRole as Role,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId,
        details: (input.details ?? {}) as object,
        ip: input.ip ?? null,
        userAgent: input.userAgent ?? null,
      },
    });
  } catch (error) {
    console.error('[audit] failed to persist audit entry', input.action, (error as Error).message);
  }
}

export function requestMeta(headers: Headers): { ip: string | null; userAgent: string | null } {
  const forwarded = headers.get('x-forwarded-for');
  return {
    ip: forwarded ? (forwarded.split(',')[0]?.trim() ?? null) : headers.get('x-real-ip'),
    userAgent: headers.get('user-agent'),
  };
}
