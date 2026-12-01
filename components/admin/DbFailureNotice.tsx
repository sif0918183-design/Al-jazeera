import { Alert } from '@/components/ui/Alert';
import type { DbFailure } from '@/lib/db-errors';

export function DbFailureNotice({ failure, what }: { failure: DbFailure; what: string }) {
  return (
    <Alert tone="error" title={`تعذّر تحميل ${what}`}>
      <p>{failure.message}</p>
      {failure.hint ? (
        <p className="mt-2">
          الخطوة المطلوبة: <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-xs">{failure.hint}</code>
        </p>
      ) : null}
      {failure.code ? <p className="mt-2 text-xs opacity-70">رمز الخطأ: {failure.code}</p> : null}
      <p className="mt-2 text-xs opacity-70">
        بقية أقسام لوحة الإدارة تعمل، والمحتوى العام يظهر بالبيانات البديلة حتى تُصلح القاعدة.
      </p>
    </Alert>
  );
}
