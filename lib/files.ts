import sharp from 'sharp';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export type DetectedType = 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';

export const ALLOWED_UPLOAD_TYPES: DetectedType[] = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

export function detectFileType(buffer: Buffer): DetectedType | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP')
    return 'image/webp';
  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') return 'application/pdf';
  return null;
}

export type SanitizedUpload = {
  buffer: Buffer;
  contentType: DetectedType;
  extension: string;
};

/**
 * Validates the real file type (magic bytes), enforces the size limit and
 * re-encodes images so EXIF/GPS metadata is removed before storage.
 */
export async function sanitizeUpload(file: File): Promise<SanitizedUpload> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('FILE_TOO_LARGE');
  }
  const original = Buffer.from(await file.arrayBuffer());
  const detected = detectFileType(original);
  if (!detected) throw new Error('FILE_TYPE');

  if (detected === 'application/pdf') {
    return { buffer: original, contentType: detected, extension: 'pdf' };
  }

  const pipeline = sharp(original, { failOn: 'error' }).rotate();
  const output =
    detected === 'image/png'
      ? await pipeline.png({ compressionLevel: 9 }).toBuffer()
      : detected === 'image/webp'
        ? await pipeline.webp({ quality: 88 }).toBuffer()
        : await pipeline.jpeg({ quality: 88, mozjpeg: true }).toBuffer();

  return {
    buffer: output,
    contentType: detected,
    extension: detected === 'image/png' ? 'png' : detected === 'image/webp' ? 'webp' : 'jpg',
  };
}
