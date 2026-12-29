'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  CreditCard,
  Briefcase,
  FileText,
  IdCard,
  LayoutDashboard,
  Newspaper,
  ScrollText,
  Settings,
  Users,
  Shield,
  Wallet,
  HandHeart,
  ExternalLink,
  LogOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { roleLabels } from '@/lib/rbac';
import type { Role } from '@prisma/client';
import { logoutAction } from '@/actions/auth';

const items = [
  { href: '/admin', label: 'نظرة عامة', icon: LayoutDashboard, permission: null },
  { href: '/admin/payments', label: 'مراجعة الدفع', icon: Wallet, permission: 'payments:review' },
  { href: '/admin/identity', label: 'مراجعة الهوية', icon: IdCard, permission: 'identity:review' },
  { href: '/admin/cards', label: 'البطاقات', icon: CreditCard, permission: 'cards:manage' },
  { href: '/admin/members', label: 'الأعضاء', icon: Users, permission: 'members:read' },
  { href: '/admin/brigade', label: 'لواء خالد بن الوليد', icon: Shield, permission: 'brigade:read' },
  { href: '/admin/content', label: 'المحتوى', icon: FileText, permission: 'content:manage' },
  { href: '/admin/pages', label: 'الصفحات', icon: Newspaper, permission: 'content:manage' },
  { href: '/admin/jobs', label: 'فرص العمل', icon: Briefcase, permission: 'content:manage' },
  { href: '/admin/volunteers', label: 'التطوع', icon: HandHeart, permission: 'volunteers:review' },
  { href: '/admin/reports', label: 'التقارير', icon: BarChart3, permission: 'reports:read' },
  { href: '/admin/settings', label: 'الإعدادات', icon: Settings, permission: 'settings:manage' },
  { href: '/admin/audit-log', label: 'سجل التدقيق', icon: ScrollText, permission: 'audit:read' },
] as const;

export function AdminShell({
  children,
  user,
  permissions,
}: {
  children: React.ReactNode;
  user: { name: string; role: Role };
  permissions: readonly string[];
}) {
  const pathname = usePathname();
  const visible = items.filter((item) => !item.permission || permissions.includes(item.permission));

  return (
    <div className="min-h-dvh bg-surface lg:flex">
      <aside className="border-b border-ink-100 bg-ink-900 text-ink-100 lg:min-h-screen lg:w-64 lg:shrink-0 lg:border-b-0">
        <div className="flex items-center justify-between gap-2 px-4 py-4 lg:block">
          <div>
            <p className="font-heading text-sm font-extrabold text-white">لوحة الإدارة</p>
            <p className="mt-0.5 text-[11px] text-accent-300">{roleLabels[user.role]}</p>
          </div>
          <div className="flex items-center gap-1 lg:mt-4">
            <Link
              href="/"
              className="rounded-lg p-2 text-ink-300 hover:bg-white/10 hover:text-white"
              aria-label="الموقع"
            >
              <ExternalLink className="h-4 w-4" aria-hidden />
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg p-2 text-ink-300 hover:bg-white/10 hover:text-white"
                aria-label="خروج"
              >
                <LogOut className="h-4 w-4" aria-hidden />
              </button>
            </form>
          </div>
        </div>

        <nav aria-label="تنقل لوحة الإدارة" className="px-2 pb-3">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
            {visible.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href} className="shrink-0">
                  <Link
                    href={item.href}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                      active
                        ? 'bg-accent-400 text-ink-900'
                        : 'text-ink-300 hover:bg-white/10 hover:text-white',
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
      </aside>

      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </main>
    </div>
  );
}
