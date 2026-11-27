import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetPasswordForm } from '@/components/forms/AuthForms';

export const metadata: Metadata = { title: 'تعيين كلمة مرور جديدة' };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <div>
        <h1 className="text-2xl">رابط غير صالح</h1>
        <p className="mt-2 text-sm text-ink-500">رابط إعادة التعيين غير صالح أو منتهي.</p>
        <Link href="/forgot-password" className="mt-6 inline-block text-sm font-semibold text-primary-600">
          طلب رابط جديد
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl">تعيين كلمة مرور جديدة</h1>
      <p className="mt-2 text-sm text-ink-500">اختر كلمة مرور قوية لا تقل عن 10 أحرف وتحتوي رقماً.</p>
      <div className="mt-8">
        <ResetPasswordForm token={token} />
      </div>
    </div>
  );
}
