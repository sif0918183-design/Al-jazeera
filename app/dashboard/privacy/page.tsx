import type { Metadata } from 'next';
import { Download, Trash2 } from 'lucide-react';
import { requireUser } from '@/lib/session';
import { prisma } from '@/lib/db';
import { requestDeletionAction } from '@/actions/membership';
import { Panel } from '@/components/ui/Surface';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';

export const metadata: Metadata = { title: 'الخصوصية وبياناتي' };
export const dynamic = 'force-dynamic';

export default async function PrivacyPage({ searchParams }: { searchParams: Promise<{ requested?: string }> }) {
  const { requested } = await searchParams;
  const user = await requireUser('/dashboard/privacy');
  const member = await prisma.member.findUnique({
    where: { id: user.id },
    select: { accountStatus: true, membershipNo: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">الخصوصية وبياناتي</h1>
        <p className="mt-2 text-sm text-ink-500">يمكنك تصدير بياناتك أو طلب حذفها وفق سياسة الخصوصية.</p>
      </div>

      {requested ? (
        <Alert tone="success" title="تم تسجيل طلب الحذف">
          تم إخفاء حسابك وتعطيله، وحُذفت ملفات الهوية. ستبقى السجلات المالية مجهّلة للأغراض المحاسبية.
        </Alert>
      ) : null}

      {member?.accountStatus === 'DELETION_REQUESTED' ? (
        <Alert tone="warning">حسابك في حالة طلب حذف. تواصل مع الإدارة لإكمال الإجراء.</Alert>
      ) : null}

      <Panel>
        <h2 className="flex items-center gap-2 text-lg">
          <Download className="h-5 w-5 text-primary-600" aria-hidden />
          تصدير بياناتي
        </h2>
        <p className="mt-2 text-sm leading-7 text-ink-500">
          حمّل نسخة من بيانات حسابك وعضويتك بصيغة JSON. لا تتضمن الملفات الحساسة، وتُسجَّل عملية التصدير في سجل التدقيق.
        </p>
        <a
          href="/api/me/export"
          className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl border border-ink-200 bg-white px-4 text-sm font-semibold text-ink-700 hover:border-primary-300"
        >
          <Download className="h-4 w-4" aria-hidden />
          تنزيل نسخة JSON
        </a>
      </Panel>

      <Panel className="border-red-100">
        <h2 className="flex items-center gap-2 text-lg text-red-800">
          <Trash2 className="h-5 w-5" aria-hidden />
          طلب حذف البيانات
        </h2>
        <p className="mt-2 text-sm leading-7 text-ink-500">
          سيتم تعطيل حسابك وحذف ملفات الهوية والإشعارات. تُجهَّل السجلات المالية بدل حذفها للحفاظ على سلامة السجلات.
          هذا الإجراء لا يمكن التراجع عنه.
        </p>
        <form action={requestDeletionAction} className="mt-4">
          <Button type="submit" variant="danger" size="sm">
            تأكيد طلب الحذف
          </Button>
        </form>
      </Panel>
    </div>
  );
}
