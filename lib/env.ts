const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
const appUrl = (
  process.env.APP_URL ??
  process.env.AUTH_URL ??
  (vercelHost ? `https://${vercelHost}` : 'http://localhost:3000')
).replace(/\/+$/, '');

function firstSet(...names: string[]): string {
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) return value;
  }
  return '';
}

const authSecret = firstSet('AUTH_SECRET', 'NEXTAUTH_SECRET');

export const env = {
  appUrl,
  authSecret,
  databaseUrl: process.env.DATABASE_URL ?? '',
  fileEncryptionKey: process.env.FILE_ENCRYPTION_KEY ?? '',
  emailFrom: process.env.EMAIL_FROM ?? 'حركة التحرير وحماية السيادة <no-reply@tahriraljazira.sd>',
  contactEmail: process.env.CONTACT_EMAIL?.trim().toLowerCase() || 'altahreer.sd@gmail.com',
  resendApiKey: process.env.RESEND_API_KEY ?? '',
  rateLimitUrl: process.env.RATE_LIMIT_REDIS_URL ?? '',
  rateLimitToken: process.env.RATE_LIMIT_REDIS_TOKEN ?? '',
  imagekit: {
    urlEndpoint: (process.env.IMAGEKIT_URL_ENDPOINT?.trim() || 'https://ik.imagekit.io/ns1fb5uyd').replace(/\/+$/, ''),
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY?.trim() ?? '',
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY?.trim() ?? '',
  },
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
  imagekit: env.imagekit.privateKey.length > 0,
  email: env.resendApiKey.length > 0,
  encryption: env.fileEncryptionKey.length >= 32,
  remoteRateLimit: Boolean(env.rateLimitUrl),
} as const;
