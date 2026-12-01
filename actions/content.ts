'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { prisma } from '@/lib/db';
import { requirePermission } from '@/lib/session';
import { recordAudit, requestMeta } from '@/lib/audit';
import { sanitizeHtml } from '@/lib/sanitize';
import { sanitizeUpload } from '@/lib/files';
import { IMAGEKIT_FOLDERS, imagekitErrorMessage, isImagekitUnavailable, uploadImage } from '@/lib/imagekit';
import { jobSchema, pageSchema, pageSectionSchema } from '@/lib/validation';
import { ui } from '@/lib/i18n/ar';
import { describeDbFailure } from '@/lib/db-errors';
import type { ActionState } from './types';

export type UploadState = { ok: boolean; path?: string; url?: string; message?: string };

function dbFailureState(error: unknown, label: string): ActionState {
  console.error(`[${label}] write failed:`, error);
  const failure = describeDbFailure(error);
  return { ok: false, message: failure.hint ? `${failure.message} الخطوة المطلوبة: ${failure.hint}` : failure.message };
}

const FOLDERS = {
  news: IMAGEKIT_FOLDERS.news,
  statements: IMAGEKIT_FOLDERS.statements,
  pages: IMAGEKIT_FOLDERS.pages,
  jobs: IMAGEKIT_FOLDERS.jobs,
  site: IMAGEKIT_FOLDERS.site,
} as const;

type FolderName = keyof typeof FOLDERS;

export async function uploadContentImageAction(formData: FormData): Promise<UploadState> {
  await requirePermission('content:manage');

  const file = formData.get('file');
  const folderName = String(formData.get('folder') ?? 'site') as FolderName;
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: 'اختر صورة أولاً.' };
  }

  const folder = FOLDERS[folderName] ?? IMAGEKIT_FOLDERS.site;
  try {
    const upload = await sanitizeUpload(file);
    if (upload.contentType === 'application/pdf') {
      return { ok: false, message: 'الملف يجب أن يكون صورة (JPG أو PNG أو WebP).' };
    }
    const stored = await uploadImage({
      buffer: upload.buffer,
      fileName: file.name.replace(/\.[^.]+$/, '') || 'image',
      folder,
      contentType: upload.contentType,
    });
    return { ok: true, path: stored.filePath, url: stored.url };
  } catch (error) {
    if (isImagekitUnavailable(error)) return { ok: false, message: imagekitErrorMessage(error) };
    if (error instanceof Error && error.message.startsWith('IMAGEKIT_UPLOAD_FAILED')) {
      return { ok: false, message: imagekitErrorMessage(error) };
    }
    if (error instanceof Error && (error.message === 'FILE_TOO_LARGE' || error.message === 'FILE_TYPE')) {
      return { ok: false, message: error.message === 'FILE_TOO_LARGE' ? 'حجم الصورة أكبر من 5 ميغابايت.' : 'صيغة الصورة غير مدعومة.' };
    }
    throw error;
  }
}

export async function savePageAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('content:manage');
  const parsed = pageSchema.safeParse({
    slug: formData.get('slug'),
    title: formData.get('title'),
    intro: formData.get('intro') ?? '',
    imageKey: formData.get('imageKey') || null,
  });
  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }

  const data = {
    title: parsed.data.title,
    content: sanitizeHtml(parsed.data.intro),
    imageKey: parsed.data.imageKey || null,
    publishedAt: new Date(),
  };
  try {
    await prisma.page.upsert({
      where: { slug: parsed.data.slug },
      update: data,
      create: { slug: parsed.data.slug, ...data },
    });

    await recordAudit({
      actorId: admin.id,
      actorRole: admin.role,
      action: 'PAGE_UPDATED',
      targetType: 'Page',
      targetId: parsed.data.slug,
      details: {},
      ...requestMeta(await headers()),
    });
  } catch (error) {
    return dbFailureState(error, 'savePageAction');
  }

  revalidatePath(`/${parsed.data.slug}`);
  revalidatePath('/admin/pages');
  return { ok: true, message: 'تم حفظ الصفحة.' };
}

export async function savePageSectionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('content:manage');
  const parsed = pageSectionSchema.safeParse({
    page: formData.get('page'),
    title: formData.get('title'),
    body: formData.get('body'),
    imageKey: formData.get('imageKey') || null,
    sortOrder: formData.get('sortOrder') ?? 0,
    published: formData.get('published') !== 'false',
  });
  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }

  const id = String(formData.get('id') ?? '');
  const data = {
    page: parsed.data.page,
    title: parsed.data.title,
    body: sanitizeHtml(parsed.data.body),
    imageKey: parsed.data.imageKey || null,
    sortOrder: parsed.data.sortOrder,
    published: parsed.data.published,
  };

  try {
    if (id) await prisma.pageSection.update({ where: { id }, data });
    else await prisma.pageSection.create({ data });

    await recordAudit({
      actorId: admin.id,
      actorRole: admin.role,
      action: id ? 'PAGE_SECTION_UPDATED' : 'PAGE_SECTION_CREATED',
      targetType: 'PageSection',
      targetId: id || parsed.data.title,
      details: { page: parsed.data.page },
      ...requestMeta(await headers()),
    });
  } catch (error) {
    return dbFailureState(error, 'savePageSectionAction');
  }

  revalidatePath(`/${parsed.data.page}`);
  revalidatePath('/admin/pages');
  return { ok: true, message: 'تم حفظ القسم.' };
}

export async function deletePageSectionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('content:manage');
  const id = String(formData.get('id') ?? '');
  const page = String(formData.get('page') ?? 'about');
  if (!id) return { ok: false, message: ui.errors.invalidInput };

  await prisma.pageSection.delete({ where: { id } }).catch(() => null);
  await recordAudit({
    actorId: admin.id,
    actorRole: admin.role,
    action: 'PAGE_SECTION_DELETED',
    targetType: 'PageSection',
    targetId: id,
    details: { page },
    ...requestMeta(await headers()),
  });

  revalidatePath(`/${page}`);
  revalidatePath('/admin/pages');
  return { ok: true, message: 'تم حذف القسم.' };
}

export async function saveJobAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('content:manage');
  const parsed = jobSchema.safeParse({
    title: formData.get('title'),
    summary: formData.get('summary') || null,
    url: formData.get('url'),
    imageKey: formData.get('imageKey') || null,
    sortOrder: formData.get('sortOrder') ?? 0,
    published: formData.get('published') !== 'false',
  });
  if (!parsed.success) {
    return { ok: false, message: ui.errors.invalidInput, errors: parsed.error.flatten().fieldErrors };
  }

  const id = String(formData.get('id') ?? '');
  const data = {
    title: parsed.data.title,
    summary: parsed.data.summary || null,
    url: parsed.data.url,
    imageKey: parsed.data.imageKey || null,
    sortOrder: parsed.data.sortOrder,
    published: parsed.data.published,
  };

  try {
    if (id) await prisma.job.update({ where: { id }, data });
    else await prisma.job.create({ data });

    await recordAudit({
      actorId: admin.id,
      actorRole: admin.role,
      action: id ? 'JOB_UPDATED' : 'JOB_CREATED',
      targetType: 'Job',
      targetId: id || parsed.data.title,
      details: { url: parsed.data.url },
      ...requestMeta(await headers()),
    });
  } catch (error) {
    return dbFailureState(error, 'saveJobAction');
  }

  revalidatePath('/jobs');
  revalidatePath('/admin/jobs');
  return { ok: true, message: 'تم حفظ فرصة العمل.' };
}

export async function deleteJobAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requirePermission('content:manage');
  const id = String(formData.get('id') ?? '');
  if (!id) return { ok: false, message: ui.errors.invalidInput };

  await prisma.job.delete({ where: { id } }).catch(() => null);
  await recordAudit({
    actorId: admin.id,
    actorRole: admin.role,
    action: 'JOB_DELETED',
    targetType: 'Job',
    targetId: id,
    details: {},
    ...requestMeta(await headers()),
  });

  revalidatePath('/jobs');
  revalidatePath('/admin/jobs');
  return { ok: true, message: 'تم حذف فرصة العمل.' };
}

export async function deletePageSectionFormAction(formData: FormData): Promise<void> {
  await deletePageSectionAction(null, formData);
}

export async function deleteJobFormAction(formData: FormData): Promise<void> {
  await deleteJobAction(null, formData);
}
