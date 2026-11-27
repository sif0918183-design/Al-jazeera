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

/**
 * Runs a database read and falls back to static content when the database is
 * not configured (preview deployments, CI builds, first deploy on Vercel).
 */
export async function withDbFallback<T>(query: () => Promise<T>, fallback: T): Promise<T> {
  if (!flags.database) return fallback;
  try {
    return await query();
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[db] falling back to static content:', (error as Error).message);
    }
    return fallback;
  }
}
