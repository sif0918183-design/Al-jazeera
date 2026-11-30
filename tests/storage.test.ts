import fs from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const KEY_HEX = 'b'.repeat(64);
const AUTH_SECRET = 'test-auth-secret-value';
const createdKeys: string[] = [];

async function loadModules(env: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [name, value] of Object.entries(env)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  const storage = await import('@/lib/storage');
  const links = await import('@/lib/signed-links');
  const crypto = await import('@/lib/crypto');
  return { storage, links, crypto };
}

describe('object storage', () => {
  let mods: Awaited<ReturnType<typeof loadModules>>;

  beforeAll(async () => {
    mods = await loadModules({
      FILE_ENCRYPTION_KEY: KEY_HEX,
      AUTH_SECRET,
      S3_ACCESS_KEY: undefined,
      S3_SECRET_KEY: undefined,
      S3_BUCKET: undefined,
      S3_ENDPOINT: undefined,
    });
  });

  afterAll(async () => {
    for (const key of createdKeys) {
      await mods.storage.deleteObject(key).catch(() => undefined);
    }
  });

  it('uses the required private bucket prefixes', () => {
    expect(Object.values(mods.storage.STORAGE_FOLDERS).sort()).toEqual([
      'documents',
      'identity-documents',
      'media',
      'membership-cards',
      'payment-receipts',
      'profile-photos',
    ]);
  });

  it('builds collision-free keys inside the requested folder', () => {
    const first = mods.storage.buildStorageKey(mods.storage.STORAGE_FOLDERS.paymentReceipts, 'png');
    const second = mods.storage.buildStorageKey(mods.storage.STORAGE_FOLDERS.paymentReceipts, 'png');
    expect(first).toMatch(/^payment-receipts\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.png$/);
    expect(first).not.toBe(second);
  });

  it('stores an encrypted upload and reads the same bytes back', async () => {
    const key = mods.storage.buildStorageKey(mods.storage.STORAGE_FOLDERS.identityDocuments, 'png');
    createdKeys.push(key);

    const original = Buffer.from('identity-bytes-that-must-not-be-readable-at-rest');
    await mods.storage.putObject(key, mods.crypto.encryptBuffer(original), 'image/png');

    const stored = await mods.storage.getObject(key);
    expect(stored.includes(original)).toBe(false);
    expect(mods.crypto.decryptBuffer(stored).equals(original)).toBe(true);
  });

  it('deletes objects', async () => {
    const key = mods.storage.buildStorageKey(mods.storage.STORAGE_FOLDERS.profilePhotos, 'jpg');
    await mods.storage.putObject(key, mods.crypto.encryptBuffer(Buffer.from('photo')), 'image/jpeg');
    await mods.storage.deleteObject(key);
    await expect(mods.storage.getObject(key)).rejects.toBeTruthy();
  });

  it('never exposes a public URL, only a short-lived signed link', () => {
    const key = mods.storage.buildStorageKey(mods.storage.STORAGE_FOLDERS.paymentReceipts, 'pdf');
    const url = mods.links.signedFileUrl(key, 'receipt', 'member-1');

    expect(url.startsWith('/api/files/')).toBe(true);
    expect(url).toContain('token=');
    expect(url).not.toMatch(/^https?:\/\//);

    const token = decodeURIComponent(url.split('token=')[1] ?? '');
    const payload = mods.links.verifyFileToken(token);
    expect(payload?.key).toBe(key);
    expect(payload?.purpose).toBe('receipt');
    expect(payload?.actorId).toBe('member-1');
  });

  it('rejects tampered and mismatched signed links', () => {
    const key = mods.storage.buildStorageKey(mods.storage.STORAGE_FOLDERS.identityDocuments, 'pdf');
    const url = mods.links.signedFileUrl(key, 'identity-document', 'member-1');
    const token = decodeURIComponent(url.split('token=')[1] ?? '');
    const [payloadPart = '', signature = ''] = token.split('.');

    const forgedPayload = Buffer.from(
      JSON.stringify({ key: 'identity-documents/other.pdf', purpose: 'identity-document', actorId: 'member-9', exp: Date.now() + 60_000 }),
    ).toString('base64url');
    expect(mods.links.verifyFileToken(`${forgedPayload}.${signature}`)).toBeNull();

    const tamperedSignature = signature.slice(0, -2) + (signature.endsWith('aa') ? 'bb' : 'aa');
    expect(mods.links.verifyFileToken(`${payloadPart}.${tamperedSignature}`)).toBeNull();
  });

  it('rejects expired links', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    const key = mods.storage.buildStorageKey(mods.storage.STORAGE_FOLDERS.membershipCards, 'pdf');
    const token = mods.links.signedFileUrl(key, 'card', 'member-1').split('token=')[1] ?? '';
    vi.setSystemTime(new Date('2026-01-01T00:10:00Z'));
    expect(mods.links.verifyFileToken(decodeURIComponent(token))).toBeNull();
    vi.useRealTimers();
  });

  it('keeps stored objects outside the public directory', async () => {
    const key = mods.storage.buildStorageKey(mods.storage.STORAGE_FOLDERS.documents, 'pdf');
    createdKeys.push(key);
    await mods.storage.putObject(key, mods.crypto.encryptBuffer(Buffer.from('%PDF-1.4')), 'application/pdf');

    const publicDir = path.join(process.cwd(), 'public');
    const localCopy = path.join(process.cwd(), '.data', 'storage', key);
    await expect(fs.access(localCopy)).resolves.toBeUndefined();
    await expect(fs.access(path.join(publicDir, key))).rejects.toBeTruthy();
  });
});
