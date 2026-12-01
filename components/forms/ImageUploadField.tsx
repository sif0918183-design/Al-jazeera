'use client';

import { useRef, useState, useTransition } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { uploadContentImageAction } from '@/actions/content';
import { cn } from '@/lib/utils';

type Folder = 'news' | 'statements' | 'pages' | 'jobs' | 'site';

/**
 * Uploads straight to ImageKit through a server action and keeps the resulting
 * path in a hidden input, so the surrounding form saves text and image together.
 */
export function ImageUploadField({
  name,
  folder,
  defaultValue,
  defaultUrl,
  label = 'الصورة',
  hint = 'JPG أو PNG أو WebP، حتى 5 ميغابايت.',
}: {
  name: string;
  folder: Folder;
  defaultValue?: string | null;
  defaultUrl?: string | null;
  label?: string;
  hint?: string;
}) {
  const [path, setPath] = useState(defaultValue ?? '');
  const [url, setUrl] = useState(defaultUrl ?? '');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    const body = new FormData();
    body.set('file', file);
    body.set('folder', folder);
    startTransition(async () => {
      const result = await uploadContentImageAction(body);
      if (result.ok && result.path) {
        setPath(result.path);
        setUrl(result.url ?? '');
      } else {
        setError(result.message ?? 'تعذّر رفع الصورة.');
      }
      if (inputRef.current) inputRef.current.value = '';
    });
  }

  function clear() {
    setPath('');
    setUrl('');
    setError(null);
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-ink-700">{label}</p>
      <input type="hidden" name={name} value={path} />
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-ink-200 bg-surface-muted/40 p-3">
        <div
          className={cn(
            'flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-ink-100',
            !url && 'text-ink-300',
          )}
        >
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-5 w-5" aria-hidden />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={pending}
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-xs font-bold text-ink-700 hover:border-primary-300 hover:text-primary-600 disabled:opacity-60"
            >
              {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <ImagePlus className="h-3.5 w-3.5" aria-hidden />}
              {pending ? 'جارٍ الرفع…' : path ? 'استبدال الصورة' : 'اختيار صورة'}
            </button>
            {path ? (
              <button
                type="button"
                onClick={clear}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-red-700 hover:underline"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
                إزالة
              </button>
            ) : null}
          </div>
          <p className={cn('mt-1.5 truncate text-xs', error ? 'text-red-700' : 'text-ink-500')}>
            {error ?? (path ? path : hint)}
          </p>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={handleChange}
      />
    </div>
  );
}
