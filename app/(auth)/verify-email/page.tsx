import type { Metadata } from 'next';
import Link from 'next/link';
import { consumeEmailToken } from '@/server/services/auth-tokens';
import { prisma } from '@/lib/db';
import { flags } from '@/lib/env';
import { Alert } from '@/components/ui/Alert';
import { ButtonLink } from '@/components/ui/Button';
import { ResendVerificationForm } from '@/components/forms/ResendVerificationForm';

export const metadata: Metadata = { title: 'تأكيد البريد الإلكتروني' };
export const dynamic = 'force-dynamic';

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; sent?: string }>;
}) {
  const { token, sent } = await searchParams;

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

  if (token) {
    const memberId = await consumeEmailToken(token, 'EMAIL_VERIFY');
    if (memberId) {
      const member = await prisma.member.findUnique({ where: { id: memberId } });
      if (member && member.accountStatus === 'PENDING_EMAIL_VERIFICATION') {
        await prisma.$transaction([
          prisma.member.update({
            where: { id: memberId },
            data: { emailVerified: new Date(), accountStatus: 'ACTIVE' },
          }),
          prisma.notification.create({
            data: {
              memberId,
              title: 'تم تفعيل عضويتك',
              body: 'تم تأكيد بريدك الإلكتروني وتفعيل العضوية الأساسية. يمكنك الآن ترقية عضويتك.',
            },
          }),
        ]);
      }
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
        <ResendVerificationForm />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl">تأكيد البريد الإلكتروني</h1>
      <p className="mt-2 text-sm leading-7 text-ink-500">
        {sent
          ? 'أرسلنا رابط التحقق إلى بريدك الإلكتروني. افتح الرسالة واضغط الرابط لتفعيل العضوية.'
          : 'أدخل بريدك الإلكتروني لإعادة إرسال رابط التحقق.'}
      </p>
      {flags.email ? null : (
        <Alert tone="warning" className="mt-4">
          خدمة البريد الإلكتروني غير مهيأة على هذا النشر، لذلك لا تُرسل رسائل التحقق. يرجى التواصل مع إدارة
          الموقع لتفعيل حسابك.
        </Alert>
      )}
      <ResendVerificationForm />
      <p className="mt-6 text-center text-sm text-ink-500">
        <Link href="/login" className="font-semibold text-primary-600 hover:text-primary-700">
          تسجيل الدخول
        </Link>
      </p>
    </div>
  );
}
