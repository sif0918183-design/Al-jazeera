import type { Metadata } from 'next';
import Link from 'next/link';
import { RegisterForm } from '@/components/forms/RegisterForm';
import { ui } from '@/lib/i18n/ar';

export const metadata: Metadata = { title: 'إنشاء حساب عضو' };

export default function RegisterPage() {
  return (
    <div>
      <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-ink-500 hover:text-primary-600 lg:hidden">
        ← الرئيسية
      </Link>
      <h1 className="text-2xl">{ui.auth.registerTitle}</h1>
      <p className="mt-2 text-sm text-ink-500">{ui.auth.registerSubtitle}</p>
      <div className="mt-8">
        <RegisterForm />
      </div>
    </div>
  );
}
