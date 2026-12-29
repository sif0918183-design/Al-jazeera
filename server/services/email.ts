import { Resend } from 'resend';
import { env, flags } from '@/lib/env';
import { site } from '@/lib/i18n/ar';
import { prisma } from '@/lib/db';

type Mail = { to: string; subject: string; html: string; text?: string };

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\"/g, '&quot;').replace(/'/g, '&#39;');
}

let client: Resend | null = null;

function resend(): Resend {
  if (!client) client = new Resend(env.resendApiKey);
  return client;
}

async function send({ to, subject, html, text }: Mail): Promise<boolean> {
  if (!flags.email) {
    if (process.env.NODE_ENV === 'production') {
      console.error('[email] RESEND_API_KEY is not set, message not sent:', subject);
      return false;
    }
    console.info(`[email:dev] to=${to} subject=${subject}`);
    if (text) console.info(`[email:dev] body: ${text}`);
    return false;
  }
  try {
    const result = await resend().emails.send({ from: env.emailFrom, to, subject, html, text });
    if (result.error) {
      console.error('[email] delivery failed', result.error.message);
      return false;
    }
    return true;
  } catch (error) {
    console.error('[email] delivery failed', (error as Error).message);
    return false;
  }
}

function layout(title: string, body: string): string {
  return `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;background:#F8F6F0;padding:32px">
    <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:16px;padding:32px;border-top:4px solid #0F5132">
      <h1 style="font-size:20px;color:#0B0F0D;margin:0 0 16px">${escapeHtml(title)}</h1>
      <div style="font-size:15px;line-height:1.9;color:#22302A">${body}</div>
      <hr style="border:none;border-top:1px solid #EFEBE1;margin:24px 0" />
      <p style="font-size:12px;color:#4A5750;margin:0">${site.name} — ${site.tagline}</p>
    </div>
  </div>`;
}

export async function sendVerificationEmail(to: string, name: string, token: string): Promise<boolean> {
  const link = `${env.appUrl}/verify-email?token=${encodeURIComponent(token)}`;
  return send({
    to,
    subject: 'رابط تأكيد بريدك الإلكتروني — حركة التحرير وحماية السيادة',
    html: layout(
      'تأكيد البريد الإلكتروني',
      '<p>مرحباً ' + escapeHtml(name) + '،</p>' +
      '<p>اضغط الرابط التالي، ثم اضغط زر «تأكيد البريد الإلكتروني» في الصفحة لتفعيل عضويتك:</p>' +
      '<p><a href="' + link + '" style="display:inline-block;background:#0F5132;color:#fff;padding:14px 26px;border-radius:10px;text-decoration:none;font-weight:700">فتح صفحة التأكيد</a></p>' +
      '<p style="font-size:12px;color:#4A5750">الرابط صالح لمدة ساعة واحدة ويُستخدم مرة واحدة فقط. إذا لم تطلب هذا التسجيل فتجاهل الرسالة.</p>' +
      '<p style="font-size:12px;word-break:break-all;direction:ltr"><a href="' + link + '">' + link + '</a></p>',
    ),
    text: 'مرحباً ' + name + '،\nلفتح صفحة تأكيد بريدك الإلكتروني اضغط الرابط التالي ثم اضغط زر التأكيد:\n' + link + '\nالرابط صالح لمدة ساعة واحدة ويُستخدم مرة واحدة فقط.',
  });
}

export async function sendPasswordResetEmail(to: string, name: string, token: string): Promise<boolean> {
  const link = `${env.appUrl}/reset-password?token=${encodeURIComponent(token)}`;
  return send({
    to,
    subject: 'إعادة تعيين كلمة المرور — حركة التحرير وحماية السيادة',
    html: layout(
      'إعادة تعيين كلمة المرور',
      `<p>مرحباً ${escapeHtml(name)}،</p><p>طلبت إعادة تعيين كلمة المرور. اضغط الرابط التالي:</p>
       <p><a href="${link}" style="display:inline-block;background:#0F5132;color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none">إعادة التعيين</a></p>
       <p style="font-size:12px;color:#4A5750">ينتهي الرابط خلال ساعة واحدة.</p>`,
    ),
    text: `إعادة تعيين كلمة المرور: ${link}`,
  });
}

export async function sendMembershipUpdate(to: string, name: string, title: string, body: string): Promise<boolean> {
  return send({ to, subject: `${title} — حركة التحرير وحماية السيادة`, html: layout(title, `<p>مرحباً ${escapeHtml(name)}،</p><p>${escapeHtml(body)}</p>`) });
}

export async function sendContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<boolean> {
  if (!flags.email) {
    console.info('[email:dev] contact message', input.subject);
    return false;
  }
  const setting = await prisma.siteSetting.findUnique({ where: { key: 'contact.email' } }).catch(() => null);
  const recipient = setting?.value?.trim().toLowerCase() || env.contactEmail;
  const safeSubject = input.subject.replace(/[\r\n]+/g, ' ').trim();
  return send({
    to: recipient,
    subject: `رسالة من الموقع: ${safeSubject}`,
    html: layout('رسالة جديدة من نموذج الاتصال', `<p>من: ${escapeHtml(input.name)} (${escapeHtml(input.email)})</p><p>${escapeHtml(input.message)}</p>`),
  });
}
