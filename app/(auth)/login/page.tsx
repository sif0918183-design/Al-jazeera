import type { Metadata } from 'next';
import Link from 'next/link';
import { LoginForm } from '@/components/forms/AuthForms';
import { ResendVerificationForm } from '@/components/forms/ResendVerificationForm';
import { ui } from '@/lib/i18n/ar';

export const metadata: Metadata = { title: 'تسجيل الدخول' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div>
      <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-ink-500 hover:text-primary-600 lg:hidden">
        ← الرئيسية
      </Link>
      <h1 className="text-2xl">{ui.auth.loginTitle}</h1>
      <p className="mt-2 text-sm text-ink-500">{ui.auth.loginSubtitle}</p>
      <div className="mt-8">
        <LoginForm next={next} />
      </div>
      <div className="mt-8 border-t border-ink-100 pt-6">
        <h2 className="text-base font-semibold">لم يصلك رابط التحقق؟</h2>
        <p className="mt-2 text-sm leading-6 text-ink-500">أدخل بريدك الإلكتروني لإرسال رابط تأكيد جديد إذا كان حسابك بحاجة إلى التفعيل.</p>
        <ResendVerificationForm />
      </div>
    </div>
  );
}
