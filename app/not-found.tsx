import Link from 'next/link';
import { ButtonLink } from '@/components/ui/Button';
import { site } from '@/lib/i18n/ar';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-6 text-center">
      <p className="font-heading text-6xl font-extrabold text-primary-500">404</p>
      <h1 className="mt-4 text-2xl">الصفحة غير موجودة</h1>
      <p className="mt-3 max-w-md text-sm leading-8 text-ink-500">
        الرابط الذي طلبته غير صحيح أو تم نقل الصفحة. يمكنك العودة إلى الصفحة الرئيسية أو تصفح {site.shortName}.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/">الرئيسية</ButtonLink>
        <ButtonLink href="/statements" variant="outline">
          البيانات الرسمية
        </ButtonLink>
      </div>
      <Link href="/contact" className="mt-6 text-sm font-semibold text-primary-600 hover:underline">
        الإبلاغ عن رابط معطّل
      </Link>
    </div>
  );
}
