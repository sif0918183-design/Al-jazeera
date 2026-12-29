'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  CreditCard,
  FileText,
  IdCard,
  LayoutDashboard,
  Lock,
  LogOut,
  ShieldCheck,
  UserRound,
  Wallet,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { site } from '@/lib/i18n/ar';
import { logoutAction } from '@/actions/auth';

const items = [
  { href: '/dashboard', label: 'نظرة عامة', icon: LayoutDashboard },
  { href: '/dashboard/membership', label: 'العضوية', icon: FileText },
  { href: '/dashboard/payment', label: 'الدفع', icon: Wallet },
  { href: '/dashboard/identity', label: 'الهوية والبطاقة', icon: IdCard },
  { href: '/dashboard/card', label: 'بطاقتي', icon: CreditCard },
  { href: '/dashboard/notifications', label: 'الإشعارات', icon: Bell },
  { href: '/dashboard/profile', label: 'ملفي الشخصي', icon: UserRound },
  { href: '/dashboard/security', label: 'الأمان', icon: ShieldCheck },
  { href: '/dashboard/privacy', label: 'الخصوصية وبياناتي', icon: Lock },
];

export function DashboardShell({
  children,
  user,
  isAdmin,
  unread,
}: {
  children: React.ReactNode;
  user: { name: string; tier: string; membershipNo: string };
  isAdmin: boolean;
  unread: number;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-dvh bg-surface">
      <header className="border-b border-ink-100 bg-white">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink-900 ring-1 ring-accent-400/40">
              <Image src="/brand/logo-mark-light.png" alt="" width={26} height={26} className="h-6 w-6 object-contain" />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block max-w-[9.5rem] truncate font-heading text-[12px] font-extrabold text-ink sm:max-w-none sm:text-sm">
                {site.compactName}
              </span>
              <span className="text-[10px] text-ink-500">لوحة العضو</span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {isAdmin ? (
              <Link
                href="/admin"
                className="hidden rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-700 hover:border-primary-300 sm:inline-flex"
              >
                لوحة الإدارة
              </Link>
            ) : null}
            <Link href="/dashboard/notifications" className="relative rounded-lg p-2 text-ink-500 hover:bg-surface-muted" aria-label="الإشعارات">
              <Bell className="h-5 w-5" aria-hidden />
              {unread > 0 ? (
                <span className="absolute -top-0.5 -end-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {unread}
                </span>
              ) : null}
            </Link>
            <div className="hidden text-end sm:block">
              <p className="text-sm font-semibold text-ink">{user.name}</p>
              <p className="text-[11px] text-ink-500">{user.membershipNo}</p>
            </div>
            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-ink-500 hover:bg-surface-muted hover:text-red-700"
              >
                <LogOut className="h-4 w-4" aria-hidden />
                <span className="hidden sm:inline">خروج</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="container-page grid gap-6 py-6 lg:grid-cols-[230px_1fr] lg:py-8">
        <nav aria-label="تنقل لوحة العضو" className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <ul className="grid grid-cols-2 gap-1.5 pb-2 lg:flex lg:flex-col lg:gap-2 lg:overflow-visible lg:pb-0">
            {items.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href} className="shrink-0 lg:shrink">
                  <Link
                    href={item.href}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                      active ? 'bg-primary-500 text-white shadow-soft' : 'text-ink-700 hover:bg-white',
                    )}
                    aria-current={active ? 'page' : undefined}
                  >
                    <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
