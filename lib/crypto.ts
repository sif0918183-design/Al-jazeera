import crypto from 'node:crypto';
import { env } from './env';

const ENC_PREFIX = Buffer.from('TJENC1');

function encryptionKey(): Buffer | null {
  const raw = env.fileEncryptionKey.trim();
  if (!raw) return null;
  if (/^[0-9a-f]{64}$/i.test(raw)) return Buffer.from(raw, 'hex');
  const decoded = Buffer.from(raw, 'base64');
  if (decoded.length === 32) return decoded;
  if (raw.length < 32) return null;
  // Accept a long passphrase without silently using a short base64 decode.
  return crypto.createHash('sha256').update(raw, 'utf8').digest();
}

/** Fails closed: storing a sensitive document unencrypted is never acceptable. */
export function encryptBuffer(plain: Buffer): Buffer {
  const key = encryptionKey();
  if (!key) throw new Error('FILE_ENCRYPTION_UNAVAILABLE');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([ENC_PREFIX, iv, cipher.getAuthTag(), ciphertext]);
}

export function decryptBuffer(stored: Buffer): Buffer {
  if (!stored.subarray(0, ENC_PREFIX.length).equals(ENC_PREFIX)) return stored;
  const key = encryptionKey();
  if (!key) throw new Error('FILE_ENCRYPTION_KEY is required to read encrypted files');
  const iv = stored.subarray(ENC_PREFIX.length, ENC_PREFIX.length + 12);
  const tag = stored.subarray(ENC_PREFIX.length + 12, ENC_PREFIX.length + 28);
  const ciphertext = stored.subarray(ENC_PREFIX.length + 28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

const STRING_PREFIX = 'TJSTR1:';

export function encryptString(value: string): string {
  return STRING_PREFIX + encryptBuffer(Buffer.from(value, 'utf8')).toString('base64');
}

/** Existing plaintext secrets remain readable and can be upgraded after successful login. */
export function decryptString(value: string): string {
  if (!value.startsWith(STRING_PREFIX)) return value;
  return decryptBuffer(Buffer.from(value.slice(STRING_PREFIX.length), 'base64')).toString('utf8');
}

export function isEncryptedString(value: string): boolean {
  return value.startsWith(STRING_PREFIX);
}

export function sha256(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function hmac(value: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}
