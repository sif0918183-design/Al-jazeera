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
        <Alert tone="success" className="mt-4">تم التحقق من الرمز وتفعيل عضويتك الأساسية بنجاح.</Alert>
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
          ? 'أرسلنا رمزاً مكوّناً من 6 أرقام إلى بريدك الإلكتروني. أدخله أدناه لتفعيل العضوية.'
          : 'أدخل الرمز الذي وصلك بالبريد، أو اطلب إعادة إرساله.'}
      </p>
      {flags.email ? null : (
        <Alert tone="warning" className="mt-4">
          خدمة البريد الإلكتروني غير مهيأة على هذا النشر، لذلك لا تُرسل رسائل التحقق. يرجى التواصل مع إدارة
          الموقع لتفعيل حسابك.
        </Alert>
      )}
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
