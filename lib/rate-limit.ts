import { env, flags } from './env';

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export type RateLimitResult = { ok: boolean; remaining: number; resetAt: number; reason?: 'limited' | 'unavailable' };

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
  const over = bucket.count > limit;
  return {
    ok: !over,
    remaining: Math.max(0, limit - bucket.count),
    resetAt: bucket.resetAt,
    reason: over ? 'limited' : undefined,
  };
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

let warnedAboutMemoryLimiter = false;

export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
  const remote = await redisLimit(key, limit, windowSeconds);
  if (remote) return remote;

  if (flags.remoteRateLimit) {
    // Redis is configured but unreachable: fail closed instead of silently
    // downgrading a shared limit to a per-instance one.
    return { ok: false, remaining: 0, resetAt: Date.now() + windowSeconds * 1000, reason: 'unavailable' };
  }

  if (process.env.NODE_ENV === 'production' && !warnedAboutMemoryLimiter) {
    warnedAboutMemoryLimiter = true;
    console.warn('[rate-limit] RATE_LIMIT_REDIS_URL is not set; using per-instance memory limits.');
  }

  return memoryLimit(key, limit, windowSeconds);
}

export async function enforceRateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const result = await rateLimit(key, limit, windowSeconds);
  return result.ok;
}
