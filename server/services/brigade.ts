import { prisma } from '@/lib/db';
import { flags } from '@/lib/env';
import { hashDeviceId, readDeviceId } from '@/lib/brigade-device';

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
