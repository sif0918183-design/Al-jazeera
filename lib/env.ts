const appUrl = (process.env.APP_URL ?? process.env.AUTH_URL ?? 'http://localhost:3000').replace(/\/+$/, '');

function firstSet(...names: string[]): string {
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) return value;
  }
  return '';
}

export const env = {
  appUrl,
  authSecret: process.env.AUTH_SECRET ?? '',
  databaseUrl: process.env.DATABASE_URL ?? '',
  fileEncryptionKey: process.env.FILE_ENCRYPTION_KEY ?? '',
  emailFrom: process.env.EMAIL_FROM ?? 'حركة تحرير الجزيرة <no-reply@tahriraljazira.sd>',
  resendApiKey: process.env.RESEND_API_KEY ?? '',
  rateLimitUrl: process.env.RATE_LIMIT_REDIS_URL ?? '',
  rateLimitToken: process.env.RATE_LIMIT_REDIS_TOKEN ?? '',
  s3: {
    accessKey: firstSet('S3_ACCESS_KEY', 'S3_ACCESS_KEY_ID', 'R2_ACCESS_KEY_ID', 'AWS_ACCESS_KEY_ID'),
    secretKey: firstSet('S3_SECRET_KEY', 'S3_SECRET_ACCESS_KEY', 'R2_SECRET_ACCESS_KEY', 'AWS_SECRET_ACCESS_KEY'),
    bucket: firstSet('S3_BUCKET', 'S3_BUCKET_NAME', 'R2_BUCKET'),
    region: firstSet('S3_REGION', 'AWS_REGION') || 'auto',
    endpoint: firstSet('S3_ENDPOINT', 'S3_ENDPOINT_URL', 'R2_ENDPOINT', 'AWS_ENDPOINT_URL'),
  },
} as const;

export const flags = {
  database: env.databaseUrl.length > 0,
  storage: Boolean(env.s3.bucket && env.s3.accessKey && env.s3.secretKey),
  email: env.resendApiKey.length > 0,
  encryption: env.fileEncryptionKey.length >= 32,
  remoteRateLimit: Boolean(env.rateLimitUrl),
} as const;
