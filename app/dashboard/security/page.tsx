import type { Metadata } from 'next';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { ShieldCheck, ShieldOff } from 'lucide-react';
import { requireUser } from '@/lib/session';
import { prisma } from '@/lib/db';
import { disableTwoFactorAction } from '@/actions/auth';
import { TwoFactorForm } from '@/components/forms/TwoFactorForm';
import { Panel } from '@/components/ui/Surface';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export const metadata: Metadata = { title: 'الأمان' };
export const dynamic = 'force-dynamic';

export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ require2fa?: string }> }) {
  const { require2fa } = await searchParams;
  const user = await requireUser('/dashboard/security');
  const member = await prisma.member.findUnique({
    where: { id: user.id },
    select: { twoFactorEnabled: true, email: true, role: true },
  });

  const secret = authenticator.generateSecret();
  const otpauth = authenticator.keyuri(member?.email ?? user.email, 'Tahrir Al-Jazira', secret);
  const qrCode = await QRCode.toDataURL(otpauth, { margin: 1, width: 320 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">الأمان</h1>
        <p className="mt-2 text-sm text-ink-500">
          المصادقة الثنائية إلزامية لحسابات الإدارة. ننصح بتفعيلها لكل الأعضاء.
        </p>
      </div>

      {require2fa ? (
        <Alert tone="warning" title="المصادقة الثنائية مطلوبة">
          يجب تفعيل المصادقة الثنائية قبل الدخول إلى لوحة الإدارة.
        </Alert>
      ) : null}

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {member?.twoFactorEnabled ? (
              <ShieldCheck className="h-6 w-6 text-emerald-600" aria-hidden />
            ) : (
              <ShieldOff className="h-6 w-6 text-ink-300" aria-hidden />
            )}
            <div>
              <p className="font-heading font-bold text-ink">المصادقة الثنائية (TOTP)</p>
              <p className="text-xs text-ink-500">رمز متغيّر كل 30 ثانية من تطبيق المصادقة.</p>
            </div>
          </div>
          <Badge tone={member?.twoFactorEnabled ? 'success' : 'neutral'}>
            {member?.twoFactorEnabled ? 'مفعّلة' : 'غير مفعّلة'}
          </Badge>
        </div>

        <div className="mt-6">
          {member?.twoFactorEnabled ? (
            <form action={disableTwoFactorAction}>
              <Button type="submit" variant="outline" size="sm">
                تعطيل المصادقة الثنائية
              </Button>
            </form>
          ) : (
            <TwoFactorForm secret={secret} qrCode={qrCode} />
          )}
        </div>
      </Panel>

      <Panel>
        <h2 className="text-lg">إرشادات أمنية</h2>
        <ul className="mt-3 list-disc space-y-2 ps-6 text-sm leading-7 text-ink-500">
          <li>لا تشارك رمز التحقق أو كلمة المرور مع أي شخص، بما في ذلك من ينتحل صفة الإدارة.</li>
          <li>تُقفل الجلسة تلقائياً بعد 8 ساعات، وتُقفل الحساب مؤقتاً بعد 5 محاولات دخول فاشلة.</li>
          <li>تُسجَّل كل عمليات الوصول إلى الملفات الحساسة في سجل التدقيق.</li>
        </ul>
      </Panel>
    </div>
  );
}
