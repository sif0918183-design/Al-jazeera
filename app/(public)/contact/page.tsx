import type { Metadata } from 'next';
import { Mail, MapPin, MessageSquare } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Surface';
import { ContactForm } from '@/components/forms/ContactForm';
import { prisma } from '@/lib/db';
import { env } from '@/lib/env';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'اتصل بنا',
  description: 'تواصل مع حركة التحرير وحماية السيادة – ولاية الجزيرة.',
};

export default async function ContactPage() {
  const setting = await prisma.siteSetting.findUnique({ where: { key: 'contact.email' } }).catch(() => null);
  const contactEmail = setting?.value?.trim().toLowerCase() || env.contactEmail;

  return (
    <>
      <PageHeader eyebrow="تواصل" title="اتصل بنا" description="للاستفسارات العامة أو الإعلامية أو المتعلقة بالعضوية." />
      <div className="container-page grid gap-8 py-14 lg:grid-cols-[0.8fr_1.2fr]">
        <aside className="space-y-4">
          <Panel className="flex items-start gap-3">
            <Mail className="mt-0.5 h-5 w-5 text-primary-600" aria-hidden />
            <div>
              <p className="font-heading font-bold text-ink">البريد الإلكتروني</p>
              <a href={`mailto:${contactEmail}`} dir="ltr" className="mt-1 block text-sm text-primary-600 hover:underline">
                {contactEmail}
              </a>
            </div>
          </Panel>
          <Panel className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 text-primary-600" aria-hidden />
            <div>
              <p className="font-heading font-bold text-ink">الموقع</p>
              <p className="mt-1 text-sm text-ink-500">ولاية الجزيرة — السودان</p>
            </div>
          </Panel>
          <Panel className="flex items-start gap-3">
            <MessageSquare className="mt-0.5 h-5 w-5 text-primary-600" aria-hidden />
            <div>
              <p className="font-heading font-bold text-ink">قبل المراسلة</p>
              <p className="mt-1 text-sm leading-7 text-ink-500">
                لا ترسل صور إثبات هوية أو إشعارات تحويل عبر البريد. استخدم لوحة العضو المخصصة لذلك.
              </p>
            </div>
          </Panel>
        </aside>

        <Panel>
          <h2 className="mb-4 text-lg">أرسل رسالة</h2>
          <ContactForm />
        </Panel>
      </div>
    </>
  );
}
