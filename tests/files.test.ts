import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { detectFileType, MAX_UPLOAD_BYTES, sanitizeUpload } from '@/lib/files';

async function pngFile(name = 'receipt.png') {
  const buffer = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#0b5c3f' } })
    .png()
    .toBuffer();
  return new File([new Uint8Array(buffer)], name, { type: 'image/png' });
}

describe('upload sanitisation', () => {
  it('detects real file types from magic bytes', () => {
    expect(detectFileType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe('image/jpeg');
    expect(detectFileType(Buffer.from('%PDF-1.7\nrest-of-file', 'ascii'))).toBe('application/pdf');
    expect(detectFileType(Buffer.from('GIF89a................', 'ascii'))).toBeNull();
    expect(detectFileType(Buffer.from('short'))).toBeNull();
  });

  it('re-encodes images and strips metadata', async () => {
    const upload = await sanitizeUpload(await pngFile());
    expect(upload.contentType).toBe('image/png');
    expect(upload.extension).toBe('png');
    expect(detectFileType(upload.buffer)).toBe('image/png');
  });

  it('rejects disguised executables', async () => {
    const fake = new File([new Uint8Array(Buffer.from('MZ\u0000\u0000binarypayload'))], 'receipt.png', {
      type: 'image/png',
    });
    await expect(sanitizeUpload(fake)).rejects.toThrow('FILE_TYPE');
  });

  it('rejects oversized uploads before parsing', async () => {
    const big = new File([new Uint8Array(MAX_UPLOAD_BYTES + 1)], 'receipt.png', { type: 'image/png' });
    await expect(sanitizeUpload(big)).rejects.toThrow('FILE_TOO_LARGE');
  });

  it('keeps PDFs untouched', async () => {
    const pdf = new File([new Uint8Array(Buffer.from('%PDF-1.4 minimal body'))], 'doc.pdf', { type: 'application/pdf' });
    const upload = await sanitizeUpload(pdf);
    expect(upload.contentType).toBe('application/pdf');
    expect(upload.extension).toBe('pdf');
  });
});
