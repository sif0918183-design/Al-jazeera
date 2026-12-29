import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { env } from './env';

const COOKIE_NAME = 'brigade_device';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const ID_PATTERN = /^[A-Za-z0-9_-]{20,64}$/;

function secret(): string {
  const value = process.env.BRIGADE_DEVICE_SECRET?.trim() || env.authSecret;
  if (value) return value;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET or BRIGADE_DEVICE_SECRET is required');
  }
  return 'dev-brigade-device-secret';
}

function signature(value: string): string {
  return createHmac('sha256', secret()).update(value).digest('base64url');
}

export function signDeviceId(id: string): string {
  return `${id}.${signature(id)}`;
}

export function parseDeviceId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const parts = raw.split('.');
  if (parts.length !== 2) return null;
  const [id, provided] = parts;
  if (!id || !provided || !ID_PATTERN.test(id)) return null;
  const expected = signature(id);
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  return id;
}

export function hashDeviceId(id: string): string {
  return createHmac('sha256', secret()).update(`device:${id}`).digest('hex');
}

export function hashIp(ip: string): string {
  return createHmac('sha256', secret()).update(`ip:${ip}`).digest('hex');
}

export async function readDeviceId(): Promise<string | null> {
  const store = await cookies();
  return parseDeviceId(store.get(COOKIE_NAME)?.value);
}

/** Only call from a Server Action or Route Handler: Server Components cannot set cookies. */
export async function ensureDeviceId(): Promise<string> {
  const store = await cookies();
  const existing = parseDeviceId(store.get(COOKIE_NAME)?.value);
  if (existing) return existing;

  const id = randomBytes(24).toString('base64url');
  store.set(COOKIE_NAME, signDeviceId(id), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: COOKIE_MAX_AGE,
  });
  return id;
}
