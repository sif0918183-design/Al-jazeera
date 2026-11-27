import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Surface';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';

export const metadata: Metadata = {
  title: 'التحقق من بطاقة عضوية',
  description: 'أدخل رمز التحقق الموجود على بطاقة العضوية الإلكترونية للتأكد من صحتها.',
  robots: { index: false, follow: false },
};

export default async function VerifyIndexPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  if (code) redirect(`/verify/${encodeURIComponent(code.trim())}`);

  return (
    <>
      <PageHeader
        eyebrow="التحقق"
        title="التحقق من بطاقة عضوية"
        description="امسح رمز QR على البطاقة، أو أدخل رمز التحقق يدوياً."
      />
      <div className="container-page max-w-lg py-14">
        <Panel>
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary-600" aria-hidden />
            <h2 className="text-lg">رمز التحقق</h2>
          </div>
          <form method="get" action="/verify" className="space-y-3">
            <Input
              name="code"
              dir="ltr"
              placeholder="أدخل رمز التحقق"
              aria-label="رمز التحقق"
              required
              minLength={20}
              className="font-mono"
            />
            <Button type="submit" className="w-full">
              تحقق
            </Button>
          </form>
          <p className="mt-4 text-xs leading-6 text-ink-500">
            تعرض صفحة التحقق الاسم ورقم العضوية والفئة والحالة وتاريخ الانتهاء فقط، ولا تعرض أي بيانات شخصية أخرى.
          </p>
        </Panel>
      </div>
    </>
  );
}
