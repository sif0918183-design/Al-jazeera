import { beforeAll, describe, expect, it, vi } from 'vitest';

const KEY_HEX = 'a'.repeat(64);

async function loadCrypto(env: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [name, value] of Object.entries(env)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  return import('@/lib/crypto');
}

describe('crypto', () => {
  let cryptoModule: Awaited<ReturnType<typeof loadCrypto>>;

  beforeAll(async () => {
    cryptoModule = await loadCrypto({ FILE_ENCRYPTION_KEY: KEY_HEX });
  });

  it('prefixes stored bytes with a version marker', () => {
    const stored = cryptoModule.encryptBuffer(Buffer.from('سري'));
    expect(stored.subarray(0, 6).toString('ascii')).toBe('TJENC1');
    expect(stored.includes(Buffer.from('سري'))).toBe(false);
  });

  it('round-trips encrypted content', () => {
    const plain = Buffer.from('identity-document-bytes');
    expect(cryptoModule.decryptBuffer(cryptoModule.encryptBuffer(plain)).equals(plain)).toBe(true);
  });

  it('encrypts and decrypts TOTP secrets while preserving legacy plaintext reads', () => {
    const secret = 'JBSWY3DPEHPK3PXP';
    const encrypted = cryptoModule.encryptString(secret);
    expect(encrypted).not.toContain(secret);
    expect(cryptoModule.isEncryptedString(encrypted)).toBe(true);
    expect(cryptoModule.decryptString(encrypted)).toBe(secret);
    expect(cryptoModule.decryptString(secret)).toBe(secret);
    expect(cryptoModule.isEncryptedString(secret)).toBe(false);
  });

  it('uses a fresh IV per call', () => {
    const a = cryptoModule.encryptBuffer(Buffer.from('same'));
    const b = cryptoModule.encryptBuffer(Buffer.from('same'));
    expect(a.equals(b)).toBe(false);
  });

  it('passes legacy unencrypted files through unchanged', () => {
    const legacy = Buffer.from('%PDF-1.7 legacy');
    expect(cryptoModule.decryptBuffer(legacy).equals(legacy)).toBe(true);
  });

  it('fails closed when no key is configured', async () => {
    const withoutKey = await loadCrypto({ FILE_ENCRYPTION_KEY: undefined });
    expect(() => withoutKey.encryptBuffer(Buffer.from('x'))).toThrow('FILE_ENCRYPTION_UNAVAILABLE');
    await loadCrypto({ FILE_ENCRYPTION_KEY: KEY_HEX });
  });

  it('derives a key from a long passphrase', async () => {
    const passphrase = 'a'.repeat(34);
    const withPassphrase = await loadCrypto({ FILE_ENCRYPTION_KEY: passphrase });
    const encrypted = withPassphrase.encryptString('passphrase-secret');
    expect(withPassphrase.decryptString(encrypted)).toBe('passphrase-secret');
    await loadCrypto({ FILE_ENCRYPTION_KEY: KEY_HEX });
  });

  it('keeps accepting a 32-byte base64 key', async () => {
    const base64Key = Buffer.alloc(32, 7).toString('base64');
    const withBase64 = await loadCrypto({ FILE_ENCRYPTION_KEY: base64Key });
    const encrypted = withBase64.encryptString('base64-secret');
    expect(withBase64.decryptString(encrypted)).toBe('base64-secret');
    await loadCrypto({ FILE_ENCRYPTION_KEY: KEY_HEX });
  });

  it('still rejects a short passphrase', async () => {
    const withShortKey = await loadCrypto({ FILE_ENCRYPTION_KEY: 'too-short' });
    expect(() => withShortKey.encryptString('x')).toThrow('FILE_ENCRYPTION_UNAVAILABLE');
    await loadCrypto({ FILE_ENCRYPTION_KEY: KEY_HEX });
  });

  it('rejects tampered ciphertext', () => {
    const stored = cryptoModule.encryptBuffer(Buffer.from('payload'));
    stored.writeUInt8(stored[stored.length - 1]! ^ 0xff, stored.length - 1);
    expect(() => cryptoModule.decryptBuffer(stored)).toThrow();
  });

  it('hashes and compares safely', () => {
    expect(cryptoModule.sha256(Buffer.from('a'))).toHaveLength(64);
    expect(cryptoModule.safeEqual('token', 'token')).toBe(true);
    expect(cryptoModule.safeEqual('token', 'other')).toBe(false);
    expect(cryptoModule.safeEqual('token', 'token-longer')).toBe(false);
    expect(cryptoModule.hmac('value', 'secret')).toBe(cryptoModule.hmac('value', 'secret'));
  });

  it('creates url-safe random tokens', () => {
    const token = cryptoModule.randomToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(token).not.toBe(cryptoModule.randomToken());
  });
});
