import { Info } from 'lucide-react';
import { flags } from '@/lib/env';

export function DemoBanner() {
  if (flags.database) return null;
  return (
    <div className="bg-accent-100 text-ink-900">
      <div className="container-page flex items-center gap-2 py-2 text-xs font-semibold sm:text-sm">
        <Info className="h-4 w-4 shrink-0" aria-hidden />
        <p>
          وضع العرض التجريبي: لم تُربط قاعدة البيانات بعد. المصادقة والعضوية والمدفوعات تحتاج إلى
          <code className="mx-1 rounded bg-white/60 px-1.5 py-0.5 font-mono text-[11px]">DATABASE_URL</code>
          على Vercel.
        </p>
      </div>
    </div>
  );
}
