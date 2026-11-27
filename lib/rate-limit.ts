import { env, flags } from './env';

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export type RateLimitResult = { ok: boolean; remaining: number; resetAt: number };

function memoryLimit(key: string, limit: number, windowSeconds: number): RateLimitResult {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    const resetAt = now + windowSeconds * 1000;
    buckets.set(key, { count: 1, resetAt });
    return { ok: true, remaining: limit - 1, resetAt };
  }
  bucket.count += 1;
  if (buckets.size > 5000) {
    for (const [bucketKey, value] of buckets) {
      if (value.resetAt <= now) buckets.delete(bucketKey);
    }
  }
  return { ok: bucket.count <= limit, remaining: Math.max(0, limit - bucket.count), resetAt: bucket.resetAt };
}

async function redisLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult | null> {
  if (!flags.remoteRateLimit) return null;
  try {
    const response = await fetch(`${env.rateLimitUrl}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.rateLimitToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', `rl:${key}`],
        ['EXPIRE', `rl:${key}`, String(windowSeconds), 'NX'],
        ['PTTL', `rl:${key}`],
      ]),
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { result?: unknown }[];
    const count = Number(data[0]?.result ?? 0);
    const ttl = Number(data[2]?.result ?? windowSeconds * 1000);
    return { ok: count <= limit, remaining: Math.max(0, limit - count), resetAt: Date.now() + Math.max(ttl, 0) };
  } catch {
    return null;
  }
}

export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
  return (await redisLimit(key, limit, windowSeconds)) ?? memoryLimit(key, limit, windowSeconds);
}

export async function enforceRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const result = await rateLimit(key, limit, windowSeconds);
  return result.ok;
}
