import { afterEach, describe, expect, it, vi } from 'vitest';

async function loadLimiter(vars: Record<string, string> = {}) {
  vi.resetModules();
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('RATE_LIMIT_REDIS_URL', '');
  vi.stubEnv('RATE_LIMIT_REDIS_TOKEN', '');
  for (const [key, value] of Object.entries(vars)) vi.stubEnv(key, value);
  return import('@/lib/rate-limit');
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('rate limiting without Redis', () => {
  it('uses per-instance memory instead of rejecting every request', async () => {
    const { rateLimit } = await loadLimiter();
    const first = await rateLimit('test:fallback', 1, 60);
    expect(first.ok).toBe(true);
    const second = await rateLimit('test:fallback', 1, 60);
    expect(second.ok).toBe(false);
    expect(second.reason).toBe('limited');
  });
});

describe('rate limiting with an unreachable Redis', () => {
  it('fails closed when a shared limiter is configured but unreachable', async () => {
    const { rateLimit } = await loadLimiter({ RATE_LIMIT_REDIS_URL: 'http://127.0.0.1:1' });
    const result = await rateLimit('test:unreachable', 1, 60);
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('unavailable');
  });
});
