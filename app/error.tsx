'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[app] unhandled error', error.digest ?? '');
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-6 text-center">
      <p className="font-heading text-5xl font-extrabold text-accent-500">!</p>
      <h1 className="mt-4 text-2xl">حدث خطأ غير متوقع</h1>
      <p className="mt-3 max-w-md text-sm leading-8 text-ink-500">
        نعتذر عن ذلك. يمكنك إعادة المحاولة، وإذا تكرر الخطأ فتواصل معنا.
      </p>
      <div className="mt-6 flex gap-3">
        <Button onClick={reset}>إعادة المحاولة</Button>
        <Link href="/" className="inline-flex h-11 items-center rounded-xl border border-ink-200 bg-white px-5 text-sm font-bold text-ink-700">
          الرئيسية
        </Link>
      </div>
    </div>
  );
}
