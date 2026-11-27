import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { cardVerifyUrl, renderCardAssets } from '@/server/services/card';

const input = {
  fullName: 'عضو تجريبي',
  membershipNo: 'TJ-2026-000042',
  tier: 'ORGANIZED',
  issuedAt: new Date('2026-01-01T00:00:00Z'),
  expiresAt: new Date('2026-01-31T00:00:00Z'),
  status: 'ACTIVE',
  verifyUrl: 'https://tahriraljazira.sd/verify/test-code',
};

describe('membership card rendering', () => {
  it('renders a PNG preview at card size', async () => {
    const { png } = await renderCardAssets(input);
    expect(png.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    expect(png.length).toBeGreaterThan(10_000);
  });

  it('renders a two page print-ready PDF', async () => {
    const { pdf } = await renderCardAssets(input);
    expect(pdf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    const document = await PDFDocument.load(pdf);
    expect(document.getPageCount()).toBe(2);
    const page = document.getPage(0);
    // 85.6mm x 54mm in PostScript points.
    expect(Math.round(page.getWidth())).toBe(243);
    expect(Math.round(page.getHeight())).toBe(153);
  });

  it('builds the public verification URL from the app URL', () => {
    expect(cardVerifyUrl('abc')).toMatch(/\/verify\/abc$/);
  });
});
