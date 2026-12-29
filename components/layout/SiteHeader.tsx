'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { nav, site, ui } from '@/lib/i18n/ar';
import { cn } from '@/lib/utils';
import { buttonClasses } from '@/components/ui/Button';
import { SessionMenu } from './SessionMenu';

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-ink-100/80 bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
      <div className="container-page flex h-[var(--header-height)] items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3" aria-label={site.name}>
          <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-ink-900 ring-1 ring-accent-400/40">
            <Image
              src="/brand/logo-mark-light.png"
              alt=""
              width={34}
              height={34}
              className="h-8 w-8 object-contain"
              priority
            />
          </span>
          <span className="leading-tight">
            <span className="block max-w-[15rem] font-heading text-[13px] font-extrabold leading-tight text-ink sm:max-w-none sm:text-sm">
              {site.shortName}
            </span>
            <span className="block text-[10px] text-ink-500 sm:text-[11px]">{site.region}</span>
          </span>
        </Link>

        <nav aria-label="التنقل الرئيسي" className="hidden items-center gap-1 lg:flex">
          {nav.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                  active
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-ink-700 hover:bg-surface-muted hover:text-ink',
                )}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <SessionMenu />
          <Link href="/register" className={buttonClasses('primary', 'md')}>
            {ui.common.joinNow}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="border-ink-200 inline-flex h-10 w-10 items-center justify-center rounded-xl border text-ink-700 lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'إغلاق القائمة' : 'فتح القائمة'}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <div id="mobile-menu" className="border-t border-ink-100 bg-surface lg:hidden">
          <nav aria-label="التنقل على الجوال" className="container-page grid gap-1 py-4">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-xl px-3 py-3 text-sm font-semibold text-ink-700 hover:bg-surface-muted"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-3 flex items-center gap-2">
              <Link href="/register" className={buttonClasses('primary', 'md', 'flex-1')}>
                {ui.common.joinNow}
              </Link>
              <Link href="/login" className={buttonClasses('outline', 'md', 'flex-1')}>
                {ui.common.login}
              </Link>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
