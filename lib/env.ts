const appUrl = (process.env.APP_URL ?? process.env.AUTH_URL ?? 'http://localhost:3000').replace(/\/+$/, '');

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
    accessKey: process.env.S3_ACCESS_KEY ?? '',
    secretKey: process.env.S3_SECRET_KEY ?? '',
    bucket: process.env.S3_BUCKET ?? '',
    region: process.env.S3_REGION ?? 'auto',
    endpoint: process.env.S3_ENDPOINT ?? '',
  },
} as const;

export const flags = {
  database: env.databaseUrl.length > 0,
  storage: Boolean(env.s3.bucket && env.s3.accessKey && env.s3.secretKey),
  email: env.resendApiKey.length > 0,
  encryption: env.fileEncryptionKey.length >= 32,
  remoteRateLimit: Boolean(env.rateLimitUrl),
} as const;
