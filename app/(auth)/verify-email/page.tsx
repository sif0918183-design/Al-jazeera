import type { Metadata } from 'next';
import Link from 'next/link';
import { inspectEmailToken } from '@/server/services/auth-tokens';
import { confirmEmailAction } from '@/actions/auth';
import { flags } from '@/lib/env';
import { Alert } from '@/components/ui/Alert';
import { ButtonLink } from '@/components/ui/Button';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { ResendVerificationForm } from '@/components/forms/ResendVerificationForm';
import { ui } from '@/lib/i18n/ar';

export const metadata: Metadata = { title: ui.auth.confirmEmailTitle };
export const dynamic = 'force-dynamic';

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; sent?: string; verified?: string; invalid?: string; error?: string }>;
}) {
  const { token, sent, verified, invalid, error } = await searchParams;

  if (!flags.database) {
    return (
      <div>
        <h1 className="text-2xl">{ui.auth.confirmEmailTitle}</h1>
        <Alert tone="warning" className="mt-4">
          قاعدة البيانات غير مهيأة، لذلك لا يمكن تأكيد البريد في وضع العرض التجريبي.
        </Alert>
      </div>
    );
  }

  if (verified === '1') return <VerifiedState />;

  if (token) {
    let inspection = null;
    try {
      inspection = await inspectEmailToken(token);
    } catch (error) {
      console.error('[verify-email] token inspection failed', error);
      return <ServiceUnavailableState />;
    }
    if (inspection?.alreadyVerified) return <VerifiedState />;
    if (inspection) {
      return (
        <div>
          <h1 className="text-2xl">{ui.auth.confirmEmailTitle}</h1>
          <p className="mt-2 text-sm leading-7 text-ink-500">{ui.auth.confirmEmailBody}</p>
          <form action={confirmEmailAction} className="mt-6">
            <input type="hidden" name="token" value={token} />
            <SubmitButton className="w-full" pendingLabel="جارٍ التأكيد…">
              {ui.auth.confirmEmailButton}
            </SubmitButton>
          </form>
          <div className="mt-8 border-t border-ink-100 pt-5">
            <ResendVerificationForm />
          </div>
        </div>
      );
    }
    return <InvalidState />;
  }

  if (invalid === '1') return <InvalidState />;
  if (error === '1') return <ServiceUnavailableState />;

  return (
    <div>
      <h1 className="text-2xl">{ui.auth.confirmEmailTitle}</h1>
      <p className="mt-2 text-sm leading-7 text-ink-500">
        {sent
          ? 'أرسلنا رابط تأكيد إلى بريدك الإلكتروني. افتح الرسالة واضغط الرابط، ثم اضغط زر التأكيد في الصفحة.'
          : 'افتح رابط التأكيد الذي وصلك بالبريد، أو اطلب إرسال رابط جديد.'}
      </p>
      {flags.email ? null : process.env.NODE_ENV === 'production' ? (
        <Alert tone="warning" className="mt-4">
          خدمة البريد الإلكتروني غير مهيأة على هذا النشر، لذلك لا يمكن إرسال روابط التحقق. يرجى التواصل مع إدارة
          الموقع لتفعيل حسابك.
        </Alert>
      ) : (
        <Alert tone="info" className="mt-4">
          وضع التطوير: يُطبع رابط التأكيد في سجل الخادم بدلاً من إرساله بالبريد.
        </Alert>
      )}
      <div className="mt-8 border-t border-ink-100 pt-5">
        <ResendVerificationForm />
      </div>
      <p className="mt-6 text-center text-sm text-ink-500">
        <Link href="/login" className="font-semibold text-primary-600 hover:text-primary-700">
          تسجيل الدخول
        </Link>
      </p>
    </div>
  );
}

function VerifiedState() {
  return (
    <div>
      <h1 className="text-2xl">تم تأكيد بريدك</h1>
      <Alert tone="success" className="mt-4">
        تم تأكيد بريدك الإلكتروني وتفعيل عضويتك الأساسية بنجاح.
      </Alert>
      <ButtonLink href="/login" className="mt-6 w-full">
        تسجيل الدخول
      </ButtonLink>
    </div>
  );
}

function ServiceUnavailableState() {
  return (
    <div>
      <h1 className="text-2xl">تعذّر التحقق الآن</h1>
      <Alert tone="error" className="mt-4">
        تعذّر الاتصال بالخدمة مؤقتاً. حدّث الصفحة بعد قليل، أو اطلب رابطاً جديداً.
      </Alert>
      <ButtonLink href="/verify-email" className="mt-6 w-full">
        إعادة المحاولة
      </ButtonLink>
    </div>
  );
}

function InvalidState() {
  return (
    <div>
      <h1 className="text-2xl">رابط غير صالح</h1>
      <Alert tone="error" className="mt-4">
        رابط التأكيد غير صالح أو منتهي الصلاحية. اطلب رابطاً جديداً من الأسفل.
      </Alert>
      <div className="mt-8 border-t border-ink-100 pt-5">
        <ResendVerificationForm />
      </div>
      <p className="mt-6 text-center text-sm text-ink-500">
        <Link href="/login" className="font-semibold text-primary-600 hover:text-primary-700">
          تسجيل الدخول
        </Link>
      </p>
    </div>
  );
}
