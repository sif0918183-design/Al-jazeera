import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Lock, ShieldCheck, Smartphone } from 'lucide-react';
import { BrigadeForm } from '@/components/forms/BrigadeForm';
import { Panel } from '@/components/ui/Surface';
import { getBrigadeStatus } from '@/server/services/brigade';

export const metadata: Metadata = {
  title: 'الانضمام للواء خالد بن الوليد',
  description: 'استمارة تسجيل عامة للانضمام إلى لواء خالد بن الوليد. لا تتطلب حساباً، وتُحفظ البيانات مشفّرة.',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function BrigadePage() {
  const status = await getBrigadeStatus();

  return (
    <>
      <section className="relative overflow-hidden bg-ink-900 text-surface">
        <div className="pattern-lines pointer-events-none absolute inset-0 opacity-30" aria-hidden />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 80% 10%, rgba(200,162,74,0.18), transparent 42%), radial-gradient(circle at 5% 95%, rgba(15,81,50,0.65), transparent 55%)',
          }}
          aria-hidden
        />

        <div className="container-page relative py-12 sm:py-16">
          <div className="mx-<secret-hidden> flex max-w-3xl flex-col items-center text-center">
            <div className="relative flex h-44 w-44 items-center justify-center rounded-full bg-ink-900 ring-1 ring-accent-400/50">
              <Image
                src="/brand/brigade-logo.png"
                alt="شعار لواء خالد بن الوليد"
                width={160}
                height={160}
                className="h-40 w-40 rounded-full object-cover"
                priority
              />
            </div>

            <p className="mt-5 text-sm font-semibold text-accent-300">استمارة تسجيل عامة</p>
            <h1 className="mt-2 text-3xl text-white sm:text-4xl">لواء خالد بن الوليد</h1>
            <p className="mt-3 text-base text-ink-300">استمارة التسجيل</p>

            <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-ink-100">
                <ShieldCheck className="h-3.5 w-3.5 text-accent-300" aria-hidden />
                لا تحتاج تسجيل دخول
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-ink-100">
                <Lock className="h-3.5 w-3.5 text-accent-300" aria-hidden />
                بيانات مشفّرة
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-ink-100">
                <Smartphone className="h-3.5 w-3.5 text-accent-300" aria-hidden />5 تسجيلات للجهاز
              </span>
            </div>
          </div>
        </div>

        <div
          className="h-1 w-full bg-gradient-to-l from-primary-500 via-accent-400 to-primary-500"
          aria-hidden
        />
      </section>

      <div className="container-page grid gap-8 py-12 lg:grid-cols-[minmax(0,1fr)_320px] lg:py-16">
        <div className="min-w-0">
          <BrigadeForm initialRemaining={status.remaining} serviceReady={status.ready} />
        </div>

        <aside className="space-y-4">
          <Panel>
            <h2 className="flex items-center gap-2 text-lg">
              <ShieldCheck className="h-5 w-5 text-primary-600" aria-hidden />
              كيف تعمل الاستمارة؟
            </h2>
            <ol className="mt-3 space-y-3 text-sm leading-7 text-ink-500">
              <li className="flex gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary-700">
                  1
                </span>
                املأ الحقول المطلوبة وأرسل الاستمارة.
              </li>
              <li className="flex gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary-700">
                  2
                </span>
                احتفظ بالرقم المرجعي الذي يظهر بعد الإرسال.
              </li>
              <li className="flex gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary-700">
                  3
                </span>
                يمكنك التسجيل حتى 5 مرات من الجهاز نفسه، ويُحفظ آخر تسجيل في متصفحك لتسهيل المراجعة.
              </li>
            </ol>
          </Panel>

          <Panel>
            <h2 className="flex items-center gap-2 text-lg">
              <Lock className="h-5 w-5 text-primary-600" aria-hidden />
              الخصوصية والأمان
            </h2>
            <ul className="mt-3 space-y-2 text-sm leading-7 text-ink-500">
              <li>تُشفّر البيانات قبل حفظها في قاعدة البيانات.</li>
              <li>لا تُعرض البيانات لأي زائر آخر، ولا تُنشر علناً.</li>
              <li>لا تطلب الاستمارة رقم الهوية الوطنية.</li>
              <li>يمكنك طلب حذف بياناتك من صفحة الاتصال.</li>
            </ul>
          </Panel>

          <div className="rounded-2xl border border-ink-100 bg-surface-muted/40 p-4 text-xs leading-6 text-ink-500">
            <p className="font-semibold text-ink-700">ملاحظة</p>
            <p className="mt-1">
              النسخة المحفوظة في متصفحك تخص هذا الجهاز فقط. إن كنت تستخدم جهازاً مشتركاً فاحذفها بعد الانتهاء.
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:text-primary-800"
          >
            <ArrowRight className="h-4 w-4" aria-hidden />
            العودة إلى الرئيسية
          </Link>
        </aside>
      </div>
    </>
  );
}
