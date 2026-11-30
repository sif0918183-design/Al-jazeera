'use client';

import { useEffect } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Surface';

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[admin] page failed', error);
  }, [error]);

  return (
    <Panel className="space-y-4">
      <h1 className="text-xl font-bold">تعذّر تحميل هذه الصفحة</h1>
      <Alert tone="error" title="خطأ في الخادم">
        لم تكتمل العملية. جرّب إعادة المحاولة، وإن تكرر الخطأ فأرسل التفاصيل التالية إلى المسؤول التقني.
      </Alert>
      <dl className="space-y-2 text-xs text-ink-600">
        <div>
          <dt className="font-semibold">الرسالة</dt>
          <dd className="mt-1 rounded-lg bg-surface-muted p-3 font-mono break-words" dir="ltr">
            {error.message || 'خطأ غير معروف'}
          </dd>
        </div>
        {error.digest ? (
          <div>
            <dt className="font-semibold">المعرّف في سجلات Vercel</dt>
            <dd className="mt-1 rounded-lg bg-surface-muted p-3 font-mono" dir="ltr">
              {error.digest}
            </dd>
          </div>
        ) : null}
      </dl>
      <Button onClick={reset}>إعادة المحاولة</Button>
    </Panel>
  );
}
