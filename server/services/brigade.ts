import { prisma } from '@/lib/db';
import { flags } from '@/lib/env';
import { hashDeviceId, readDeviceId } from '@/lib/brigade-device';
import { decryptString } from '@/lib/crypto';
import type { BrigadeAdminRecord, BrigadeRegistrationData } from '@/lib/brigade-data';

export const BRIGADE_MAX_SUBMISSIONS = 5;

export type BrigadeStatus = {
  remaining: number;
  ready: boolean;
};

/**
 * Reads the signed device cookie and returns how many submissions are left.
 * A missing cookie means this browser has not submitted yet, so the full
 * allowance is available. Any storage failure fails closed for new writes.
 */
export async function getBrigadeStatus(): Promise<BrigadeStatus> {
  if (!flags.database || !flags.encryption) {
    return { remaining: BRIGADE_MAX_SUBMISSIONS, ready: false };
  }

  try {
    const deviceId = await readDeviceId();
    if (!deviceId) return { remaining: BRIGADE_MAX_SUBMISSIONS, ready: true };

    const device = await prisma.brigadeDevice.findUnique({
      where: { deviceHash: hashDeviceId(deviceId) },
      select: { submissions: true },
    });

    return {
      remaining: Math.max(0, BRIGADE_MAX_SUBMISSIONS - (device?.submissions ?? 0)),
      ready: true,
    };
  } catch {
    return { remaining: BRIGADE_MAX_SUBMISSIONS, ready: false };
  }
}

/** Admin-only: decrypts the stored payloads and fails per-row instead of the whole list. */
export async function listBrigadeRegistrations(): Promise<BrigadeAdminRecord[]> {
  const rows = await prisma.brigadeRegistration.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      reference: true,
      payload: true,
      status: true,
      createdAt: true,
      consentAt: true,
      userAgent: true,
    },
  });

  return rows.map((row) => {
    try {
      const parsed = JSON.parse(decryptString(row.payload)) as BrigadeRegistrationData;
      return { ...row, data: parsed, decryptError: false };
    } catch (error) {
      console.error('[brigade] failed to decrypt admin record', row.reference, (error as Error).name);
      return { ...row, data: null, decryptError: true };
    }
  });
}
