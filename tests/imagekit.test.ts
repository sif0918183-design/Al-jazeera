import { describe, expect, it } from 'vitest';
import {
  IMAGEKIT_FOLDERS,
  imagekitErrorMessage,
  imagekitUrl,
  isImagekitReady,
  isImagekitUnavailable,
} from '@/lib/imagekit';
import { env } from '@/lib/env';

describe('imagekitUrl', () => {
  it('returns an empty string when there is no image', () => {
    expect(imagekitUrl(null)).toBe('');
    expect(imagekitUrl(undefined)).toBe('');
    expect(imagekitUrl('')).toBe('');
  });

  it('prefixes stored file paths with the configured endpoint', () => {
    expect(imagekitUrl('/tahrir/news/cover.jpg')).toBe(`${env.imagekit.urlEndpoint}/tahrir/news/cover.jpg`);
    expect(imagekitUrl('tahrir/news/cover.jpg')).toBe(`${env.imagekit.urlEndpoint}/tahrir/news/cover.jpg`);
  });

  it('adds a transformation query when requested', () => {
    expect(imagekitUrl('/tahrir/news/cover.jpg', 'w-600')).toBe(
      `${env.imagekit.urlEndpoint}/tahrir/news/cover.jpg?tr=w-600`,
    );
  });

  it('passes absolute URLs through untouched', () => {
    expect(imagekitUrl('https://example.com/a.png', 'w-600')).toBe('https://example.com/a.png');
  });
});

describe('imagekit configuration', () => {
  it('uses a dedicated folder per content type', () => {
    for (const folder of Object.values(IMAGEKIT_FOLDERS)) {
      expect(folder.startsWith('/tahrir/')).toBe(true);
    }
    expect(new Set(Object.values(IMAGEKIT_FOLDERS)).size).toBe(Object.values(IMAGEKIT_FOLDERS).length);
  });

  it('is unavailable until the private key is configured', () => {
    expect(isImagekitReady).toBe(Boolean(process.env.IMAGEKIT_PRIVATE_KEY?.trim()));
  });
});

describe('imagekit errors', () => {
  it('detects the missing configuration error', () => {
    expect(isImagekitUnavailable(new Error('IMAGEKIT_NOT_CONFIGURED'))).toBe(true);
    expect(isImagekitUnavailable(new Error('something else'))).toBe(false);
  });

  it('turns internal codes into Arabic guidance', () => {
    expect(imagekitErrorMessage(new Error('IMAGEKIT_NOT_CONFIGURED'))).toContain('IMAGEKIT_PRIVATE_KEY');
    expect(imagekitErrorMessage(new Error('IMAGEKIT_UPLOAD_FAILED:401'))).toContain('ImageKit');
    expect(imagekitErrorMessage(new Error('boom'))).toBe('تعذّر رفع الصورة.');
  });
});
