import { env, flags } from './env';

/**
 * Folders inside the ImageKit media library. Public content lives here; member
 * documents stay in the encrypted private store and never reach ImageKit.
 */
export const IMAGEKIT_FOLDERS = {
  news: '/tahrir/news',
  statements: '/tahrir/statements',
  pages: '/tahrir/pages',
  jobs: '/tahrir/jobs',
  site: '/tahrir/site',
} as const;

export type ImagekitFolder = (typeof IMAGEKIT_FOLDERS)[keyof typeof IMAGEKIT_FOLDERS];

const UPLOAD_URL = 'https://upload.imagekit.io/api/v1/files/upload';

export const isImagekitReady = flags.imagekit;

export function isImagekitUnavailable(error: unknown): boolean {
  return error instanceof Error && error.message === 'IMAGEKIT_NOT_CONFIGURED';
}

/** Builds a delivery URL, with an optional ImageKit transformation string. */
export function imagekitUrl(pathOrUrl: string | null | undefined, transform?: string): string {
  if (!pathOrUrl) return '';
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const path = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${env.imagekit.urlEndpoint}${path}${transform ? `?tr=${transform}` : ''}`;
}

export type UploadedImage = {
  filePath: string;
  url: string;
  size: number;
  width: number | null;
  height: number | null;
};

type ImagekitResponse = {
  filePath?: string;
  url?: string;
  size?: number;
  width?: number;
  height?: number;
  message?: string;
};

export async function uploadImage(input: {
  buffer: Buffer;
  fileName: string;
  folder: ImagekitFolder;
  contentType: string;
}): Promise<UploadedImage> {
  if (!flags.imagekit) throw new Error('IMAGEKIT_NOT_CONFIGURED');

  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(input.buffer)], { type: input.contentType }), input.fileName);
  form.append('fileName', input.fileName);
  form.append('folder', input.folder);
  form.append('useUniqueFileName', 'true');

  const response = await fetch(UPLOAD_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${env.imagekit.privateKey}:`).toString('base64')}`,
    },
    body: form,
    cache: 'no-store',
  });

  const payload = (await response.json().catch(() => ({}))) as ImagekitResponse;
  if (!response.ok || !payload.filePath) {
    throw new Error(`IMAGEKIT_UPLOAD_FAILED:${payload.message ?? response.status}`);
  }

  return {
    filePath: payload.filePath,
    url: payload.url ?? imagekitUrl(payload.filePath),
    size: payload.size ?? input.buffer.length,
    width: payload.width ?? null,
    height: payload.height ?? null,
  };
}

export function imagekitErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : '';
  if (message === 'IMAGEKIT_NOT_CONFIGURED') {
    return 'خدمة الصور غير مهيأة. أضف IMAGEKIT_PRIVATE_KEY إلى متغيّرات البيئة.';
  }
  if (message.startsWith('IMAGEKIT_UPLOAD_FAILED')) {
    return 'تعذّر رفع الصورة إلى ImageKit. تحقق من المفتاح الخاص ومن حجم الملف.';
  }
  return 'تعذّر رفع الصورة.';
}
