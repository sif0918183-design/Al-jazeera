'use client';

import { useState } from 'react';
import { Paperclip } from 'lucide-react';
import { cn } from '@/lib/utils';

export function FileInput({
  id,
  name,
  accept,
  required,
  className,
}: {
  id: string;
  name: string;
  accept?: string;
  required?: boolean;
  className?: string;
}) {
  const [fileName, setFileName] = useState<string | null>(null);

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-xl border border-dashed border-ink-200 bg-surface-muted/40 px-3.5 py-2.5',
        className,
      )}
    >
      <label
        htmlFor={id}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-xs font-bold text-ink-700 hover:border-primary-300 hover:text-primary-600"
      >
        <Paperclip className="h-3.5 w-3.5" aria-hidden />
        اختيار ملف
      </label>
      <span className={cn('truncate text-xs', fileName ? 'text-ink-700' : 'text-ink-300')}>
        {fileName ?? 'لم يتم اختيار ملف بعد'}
      </span>
      <input
        id={id}
        name={name}
        type="file"
        accept={accept}
        required={required}
        className="sr-only"
        onChange={(event) => setFileName(event.target.files?.[0]?.name ?? null)}
      />
    </div>
  );
}
