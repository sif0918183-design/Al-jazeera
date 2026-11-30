import { describe, expect, it, vi } from 'vitest';

async function loadEmail(vars: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [name, value] of Object.entries(vars)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  return import('@/server/services/email');
}

describe('email delivery reporting', () => {
  it('reports failure instead of pretending to send when Resend is not configured', async () => {
    const email = await loadEmail({ RESEND_API_KEY: undefined });
    await expect(email.sendVerificationEmail('member@example.com', 'عضو', 'token-value-1234567890')).resolves.toBe(false);
    await expect(email.sendPasswordResetEmail('member@example.com', 'عضو', 'token-value-1234567890')).resolves.toBe(false);
  });
});
