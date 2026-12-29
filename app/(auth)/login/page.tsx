import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/forms/AuthForms';
import { ResendVerificationForm } from '@/components/forms/ResendVerificationForm';
import { Alert } from '@/components/ui/Alert';
import { getCurrentUser } from '@/lib/session';
import { safeRedirectPath } from '@/lib/safe-redirect';
import { ui } from '@/lib/i18n/ar';

export const metadata: Metadata = { title: 'تسجيل الدخول' };
export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; twoFactor?: string }>;
}) {
  const { next, twoFactor } = await searchParams;
  const user = await getCurrentUser().catch(() => null);
  if (user) {
    const target = safeRedirectPath(next);
    redirect(target === '/login' || target.startsWith('/login?') || target.startsWith('/login/') ? '/dashboard' : target);
  }

  return (
    <div>
      <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-ink-500 hover:text-primary-600 lg:hidden">
        ← الرئيسية
      </Link>
      <h1 className="text-2xl">{ui.auth.loginTitle}</h1>
      <p className="mt-2 text-sm text-ink-500">{ui.auth.loginSubtitle}</p>
      {twoFactor === 'enabled' ? (
        <Alert tone="success" className="mt-6">
          تم تفعيل المصادقة الثنائية. سجّل الدخول من جديد باستخدام الرمز من تطبيق المصادقة.
        </Alert>
      ) : null}
      {twoFactor === 'disabled' ? (
        <Alert tone="info" className="mt-6">
          تم تعطيل المصادقة الثنائية. سجّل الدخول من جديد.
        </Alert>
      ) : null}
      <div className="mt-8">
        <LoginForm next={next} />
      </div>
      <details className="mt-8 rounded-xl border border-ink-100 bg-white/70 p-4">
        <summary className="cursor-pointer text-sm font-semibold text-ink-700">{ui.auth.resendTitle}</summary>
        <p className="mt-2 text-sm leading-6 text-ink-500">{ui.auth.resendHint}</p>
        <ResendVerificationForm />
      </details>
    </div>
  );
}
