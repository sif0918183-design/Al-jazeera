import { PrismaClient } from '@prisma/client';
import { flags } from './env';

const globalForPrisma = globalThis as unknown as { __prisma?: PrismaClient };

export function getPrisma(): PrismaClient {
  if (!globalForPrisma.__prisma) {
    globalForPrisma.__prisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }
  return globalForPrisma.__prisma;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property, receiver) {
    const client = getPrisma();
    const value = Reflect.get(client, property, receiver);
    return typeof value === 'function' ? value.bind(client) : value;
  },
});

export const isDatabaseConfigured = flags.database;

let fallbackReported = false;

/**
 * Runs a database read and falls back to static content when the database is
 * not configured (preview deployments, CI builds, first deploy on Vercel).
 * A read that fails on a configured database is logged once per instance so the
 * cause shows up in the host logs instead of only on the page.
 */
export async function withDbFallback<T>(query: () => Promise<T>, fallback: T): Promise<T> {
  if (!flags.database) return fallback;
  try {
    return await query();
  } catch (error) {
    if (!fallbackReported) {
      fallbackReported = true;
      console.error('[db] falling back to static content:', error instanceof Error ? error.message : error);
    }
    return fallback;
  }
}
