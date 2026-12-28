import { env } from './env';
import { hmac, safeEqual } from './crypto';

export type FilePurpose = 'identity-photo' | 'identity-document' | 'receipt' | 'card' | 'profile-photo';

type TokenPayload = {
  key: string;
  purpose: FilePurpose;
  actorId: string;
  exp: number;
};

const TTL_SECONDS = 300;

function secret(): string {
  if (env.authSecret) return env.authSecret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET is required to sign file links in production.');
  }
  return 'dev-insecure-secret-change-me';
}

export function createFileToken(key: string, purpose: FilePurpose, actorId: string): string {
  const payload: TokenPayload = { key, purpose, actorId, exp: Date.now() + TTL_SECONDS * 1000 };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${encoded}.${hmac(encoded, secret())}`;
}

export function verifyFileToken(token: string): TokenPayload | null {
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature) return null;
  if (!safeEqual(signature, hmac(encoded, secret()))) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload.key || !payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function signedFileUrl(key: string, purpose: FilePurpose, actorId: string): string {
  const id = Buffer.from(key).toString('base64url');
  return `/api/files/${id}?token=${encodeURIComponent(createFileToken(key, purpose, actorId))}`;
}
