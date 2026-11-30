import fs from 'node:fs/promises';
import path from 'node:path';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { env, flags } from './env';

const LOCAL_ROOT = path.join(process.cwd(), '.data', 'storage');

/**
 * Object prefixes inside the private bucket (Cloudflare R2). Nothing here is
 * ever served publicly: reads go through /api/files with a short-lived token.
 */
export const STORAGE_FOLDERS = {
  paymentReceipts: 'payment-receipts',
  profilePhotos: 'profile-photos',
  identityDocuments: 'identity-documents',
  membershipCards: 'membership-cards',
  media: 'media',
  documents: 'documents',
} as const;

export type StorageFolder = (typeof STORAGE_FOLDERS)[keyof typeof STORAGE_FOLDERS];

let client: S3Client | null = null;

function s3(): S3Client {
  if (!client) {
    client = new S3Client({
      region: env.s3.region,
      endpoint: env.s3.endpoint || undefined,
      forcePathStyle: Boolean(env.s3.endpoint),
      credentials: { accessKeyId: env.s3.accessKey, secretAccessKey: env.s3.secretKey },
    });
  }
  return client;
}

export const isStorageReady = flags.storage;

export function isStorageUnavailable(error: unknown): boolean {
  return error instanceof Error && error.message === 'STORAGE_NOT_CONFIGURED';
}

function localPath(key: string): string {
  const safeKey = key.replace(/\.\./g, '').replace(/^\/+/, '');
  return path.join(LOCAL_ROOT, safeKey);
}

function assertWritable() {
  if (flags.storage) return;
  // Serverless filesystems are read-only, so a missing bucket config must fail
  // loudly instead of silently writing to a disk that disappears.
  if (process.env.VERCEL) throw new Error('STORAGE_NOT_CONFIGURED');
}

export async function putObject(key: string, body: Buffer, contentType: string): Promise<void> {
  assertWritable();
  if (flags.storage) {
    await s3().send(
      new PutObjectCommand({
        Bucket: env.s3.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        ServerSideEncryption: 'AES256',
      }),
    );
    return;
  }
  const target = localPath(key);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, body);
}

export async function getObject(key: string): Promise<Buffer> {
  if (flags.storage) {
    const result = await s3().send(new GetObjectCommand({ Bucket: env.s3.bucket, Key: key }));
    const bytes = await result.Body?.transformToByteArray();
    if (!bytes) throw new Error('EMPTY_OBJECT');
    return Buffer.from(bytes);
  }
  return fs.readFile(localPath(key));
}

export async function deleteObject(key: string): Promise<void> {
  if (flags.storage) {
    await s3().send(new DeleteObjectCommand({ Bucket: env.s3.bucket, Key: key }));
    return;
  }
  await fs.rm(localPath(key), { force: true });
}

export function buildStorageKey(folder: StorageFolder, extension: string): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const random = crypto.randomUUID();
  return `${folder}/${year}/${month}/${random}.${extension}`;
}
