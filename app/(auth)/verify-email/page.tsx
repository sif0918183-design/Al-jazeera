import type { Metadata } from 'next';
import Link from 'next/link';
import { verifyEmailToken } from '@/server/services/auth-tokens';
import { flags } from '@/lib/env';
import { Alert } from '@/components/ui/Alert';
import { ButtonLink } from '@/components/ui/Button';
import { ResendVerificationForm } from '@/components/forms/ResendVerificationForm';
import { VerifyEmailCodeForm } from '@/components/forms/VerifyEmailCodeForm';

export const metadata: Metadata = { title: 'تأكيد البريد الإلكتروني' };
export const dynamic = 'force-dynamic';

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; sent?: string; verified?: string }>;
}) {
  const { token, sent, verified } = await searchParams;

  if (!flags.database) {
    return (
      <div>
        <h1 className="text-2xl">تأكيد البريد الإلكتروني</h1>
        <Alert tone="warning" className="mt-4">
          قاعدة البيانات غير مهيأة، لذلك لا يمكن تأكيد البريد في وضع العرض التجريبي.
        </Alert>
      </div>
    );
  }

  if (verified === '1') {
    return (
      <div>
        <h1 className="text-2xl">تم تأكيد بريدك</h1>
        <Alert tone="success" className="mt-4">تم تأكيد بريدك الإلكتروني وتفعيل عضويتك الأساسية بنجاح.</Alert>
        <ButtonLink href="/login" className="mt-6 w-full">تسجيل الدخول</ButtonLink>
      </div>
    );
  }

  if (token) {
    const memberId = await verifyEmailToken(token);
    if (memberId) {
      return (
        <div>
          <h1 className="text-2xl">تم تأكيد بريدك</h1>
          <Alert tone="success" className="mt-4">
            تم تفعيل عضويتك الأساسية. يمكنك الآن تسجيل الدخول ومتابعة عضويتك.
          </Alert>
          <ButtonLink href="/login" className="mt-6 w-full">
            تسجيل الدخول
          </ButtonLink>
        </div>
      );
    }

    return (
      <div>
        <h1 className="text-2xl">رابط غير صالح</h1>
        <Alert tone="error" className="mt-4">
          رابط التأكيد غير صالح أو منتهي. اطلب رابطاً جديداً من الأسفل.
        </Alert>
        <p className="mt-5 text-sm text-ink-500">يمكنك أيضاً استخدام رمز رقمي من رسالة تحقق سابقة:</p>
        <VerifyEmailCodeForm />
        <div className="mt-8 border-t border-ink-100 pt-5"><ResendVerificationForm /></div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl">تأكيد البريد الإلكتروني</h1>
      <p className="mt-2 text-sm leading-7 text-ink-500">
        {sent
          ? 'أرسلنا رابط تأكيد إلى بريدك الإلكتروني. افتح الرسالة واضغط زر «تأكيد البريد الإلكتروني» لإكمال التفعيل.'
          : 'افتح رابط التأكيد الذي وصلك بالبريد، أو اطلب إرسال رابط جديد.'}
      </p>
      {flags.email ? null : (
        <Alert tone="warning" className="mt-4">
          خدمة البريد الإلكتروني غير مهيأة على هذا النشر، لذلك لا يمكن إرسال روابط التحقق. يرجى التواصل مع إدارة
          الموقع لتفعيل حسابك.
        </Alert>
      )}
      <p className="mt-5 text-sm text-ink-500">إذا كانت لديك رسالة تحقق قديمة تحتوي على رمز رقمي، يمكنك استخدامه هنا:</p>
      <VerifyEmailCodeForm />
      <div className="mt-8 border-t border-ink-100 pt-5"><ResendVerificationForm /></div>
      <p className="mt-6 text-center text-sm text-ink-500">
        <Link href="/login" className="font-semibold text-primary-600 hover:text-primary-700">
          تسجيل الدخول
        </Link>
      </p>
    </div>
  );
}
