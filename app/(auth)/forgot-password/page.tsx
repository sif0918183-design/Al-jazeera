import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/components/forms/AuthForms';

export const metadata: Metadata = { title: 'استعادة كلمة المرور' };

export default function ForgotPasswordPage() {
  return (
    <div>
      <h1 className="text-2xl">استعادة كلمة المرور</h1>
      <p className="mt-2 text-sm text-ink-500">أدخل بريدك الإلكتروني وسنرسل لك رابط إعادة التعيين.</p>
      <div className="mt-8">
        <ForgotPasswordForm />
      </div>
    </div>
  );
}
