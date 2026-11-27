import type { Metadata } from 'next';
import { requireAdminAccess } from '@/lib/session';
import { PERMISSIONS, can } from '@/lib/rbac';
import { AdminShell } from '@/components/layout/AdminShell';

export const metadata: Metadata = {
  title: { default: 'لوحة الإدارة', template: '%s | لوحة الإدارة' },
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdminAccess();
  const permissions = PERMISSIONS.filter((permission) => can(user.role, permission));

  return (
    <AdminShell user={{ name: user.name, role: user.role }} permissions={permissions}>
      {children}
    </AdminShell>
  );
}
