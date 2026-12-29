import Image from 'next/image';
import Link from 'next/link';
import { Briefcase, Mail, MapPin, ShoppingBag } from 'lucide-react';
import { nav, site } from '@/lib/i18n/ar';

export function SiteFooter() {
  return (
    <footer className="mt-20 bg-ink-900 text-ink-100">
      <div className="container-page grid gap-10 py-14 md:grid-cols-5">
        <div className="md:col-span-2">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/5 ring-1 ring-accent-400/40">
              <Image
                src="/brand/logo-mark-light.png"
                alt=""
                width={36}
                height={36}
                className="h-9 w-9 object-contain"
              />
            </span>
            <div>
              <p className="font-heading text-lg font-extrabold text-white">{site.name}</p>
              <p className="text-sm text-accent-300">{site.tagline}</p>
            </div>
          </div>
          <p className="mt-5 max-w-md text-sm leading-8 text-ink-300">
            موقع رسمي للتعريف بالحركة وبرنامجها وبياناتها، ويتيح الانضمام إلكترونياً ومتابعة العضوية والبطاقة
            الإلكترونية. العضوية الأساسية مجانية، والاشتراكات المدفوعة اختيارية ولا تمنح صلاحيات سياسية.
          </p>
          <p className="mt-4 font-heading text-sm text-accent-300">{site.slogan}</p>
        </div>

        <div>
          <p className="mb-4 font-heading text-sm font-bold text-white">روابط سريعة</p>
          <ul className="space-y-2.5 text-sm text-ink-300">
            {nav.slice(0, 5).map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="transition-colors hover:text-accent-300">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/brigade" className="transition-colors hover:text-accent-300">
                الانضمام للواء خالد بن الوليد
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="mb-4 font-heading text-sm font-bold text-white">فرص عمل</p>
          <ul className="space-y-3 text-sm text-ink-300">
            <li>
              <Link href="/jobs" className="flex items-start gap-2 hover:text-accent-300">
                <Briefcase className="mt-0.5 h-4 w-4 text-accent-400" aria-hidden />
                <span>الفرص المتاحة حالياً</span>
              </Link>
            </li>
            <li className="text-ink-400 text-xs leading-6">
              نعلن عن وظائف بالتعاون مع شركائنا، والتقديم يتم عبر رابط كل فرصة.
            </li>
          </ul>
        </div>

        <div>
          <p className="mb-4 font-heading text-sm font-bold text-white">المتجر</p>
          <ul className="space-y-3 text-sm text-ink-300">
            <li>
              <a
                href={site.storeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2 hover:text-accent-300"
              >
                <ShoppingBag className="mt-0.5 h-4 w-4 text-accent-400" aria-hidden />
                <span>متجر الحركة</span>
              </a>
            </li>
            <li className="text-ink-400 text-xs leading-6">منتجات الحركة عبر متجر zoonasd.</li>
          </ul>
        </div>

        <div>
          <p className="mb-4 font-heading text-sm font-bold text-white">تواصل ومعلومات</p>
          <ul className="space-y-3 text-sm text-ink-300">
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 text-accent-400" aria-hidden />
              <span>ولاية الجزيرة — السودان</span>
            </li>
            <li className="flex items-start gap-2">
              <Mail className="mt-0.5 h-4 w-4 text-accent-400" aria-hidden />
              <a href="mailto:info@tahriraljazira.sd" className="hover:text-accent-300">
                info@tahriraljazira.sd
              </a>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-accent-300">
                سياسة الخصوصية
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-accent-300">
                الشروط والأحكام
              </Link>
            </li>
            <li>
              <Link href="/verify" className="hover:text-accent-300">
                التحقق من بطاقة عضوية
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-ink-300 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {site.name}. جميع الحقوق محفوظة.
          </p>
          <p>تأسست في {site.founded} — لا نستخدم تتبّعاً إعلانياً.</p>
        </div>
      </div>
    </footer>
  );
}
