import { describe, expect, it, vi } from 'vitest';

const MANAGED = [
  'S3_ACCESS_KEY', 'S3_ACCESS_KEY_ID', 'R2_ACCESS_KEY_ID', 'AWS_ACCESS_KEY_ID',
  'S3_SECRET_KEY', 'S3_SECRET_ACCESS_KEY', 'R2_SECRET_ACCESS_KEY', 'AWS_SECRET_ACCESS_KEY',
  'S3_BUCKET', 'S3_BUCKET_NAME', 'R2_BUCKET',
  'S3_REGION', 'AWS_REGION',
  'S3_ENDPOINT', 'S3_ENDPOINT_URL', 'R2_ENDPOINT', 'AWS_ENDPOINT_URL',
  'DATABASE_URL',
];

async function loadEnv(vars: Record<string, string>) {
  vi.resetModules();
  for (const name of MANAGED) delete process.env[name];
  Object.assign(process.env, vars);
  return import('@/lib/env');
}

describe('storage configuration', () => {
  it('reads the canonical S3 names', async () => {
    const { env, flags } = await loadEnv({
      S3_ACCESS_KEY: 'key',
      S3_SECRET_KEY: 'secret',
      S3_BUCKET: 'tahrir-aljazira-files',
      S3_ENDPOINT: 'https://account.r2.cloudflarestorage.com',
    });
    expect(flags.storage).toBe(true);
    expect(env.s3.region).toBe('auto');
    expect(env.s3.bucket).toBe('tahrir-aljazira-files');
  });

  it('accepts the R2 and AWS style aliases', async () => {
    const { env, flags } = await loadEnv({
      R2_ACCESS_KEY_ID: 'key',
      R2_SECRET_ACCESS_KEY: 'secret',
      R2_BUCKET: 'tahrir-aljazira-files',
      R2_ENDPOINT: 'https://account.r2.cloudflarestorage.com',
      S3_REGION: 'auto',
    });
    expect(flags.storage).toBe(true);
    expect(env.s3.accessKey).toBe('key');
    expect(env.s3.endpoint).toBe('https://account.r2.cloudflarestorage.com');
  });

  it('stays unconfigured while any credential is missing', async () => {
    const { flags } = await loadEnv({ S3_ACCESS_KEY: 'key', S3_BUCKET: 'tahrir-aljazira-files' });
    expect(flags.storage).toBe(false);
  });
});
