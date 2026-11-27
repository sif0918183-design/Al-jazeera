import Image from 'next/image';
import Link from 'next/link';
import { site } from '@/lib/i18n/ar';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-ink-900 p-10 text-surface lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 pattern-lines opacity-30" aria-hidden />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 80% 10%, rgba(200,162,74,0.18), transparent 45%), radial-gradient(circle at 10% 90%, rgba(15,81,50,0.6), transparent 55%)',
          }}
          aria-hidden
        />
        <Link href="/" className="relative flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/5 ring-1 ring-accent-400/40">
            <Image src="/brand/logo-mark-light.png" alt="" width={38} height={38} className="h-9 w-9 object-contain" />
          </span>
          <span>
            <span className="block font-heading text-base font-extrabold text-white">{site.name}</span>
            <span className="text-xs text-accent-300">{site.tagline}</span>
          </span>
        </Link>

        <div className="relative">
          <p className="font-heading text-3xl leading-snug text-white">{site.slogan}</p>
          <p className="mt-4 max-w-sm text-sm leading-8 text-ink-300">
            العضوية الأساسية مجانية وتُفعّل بعد تأكيد البريد الإلكتروني. الفئات المدفوعة اختيارية وتمنح مزايا خدمية
            فقط.
          </p>
        </div>

        <p className="relative text-xs text-ink-300">
          تأسست {site.founded} — {site.domain}
        </p>
      </aside>

      <main className="flex items-center justify-center bg-surface px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
