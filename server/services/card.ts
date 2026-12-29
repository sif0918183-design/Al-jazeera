import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import QRCode from 'qrcode';
import { PDFDocument } from 'pdf-lib';
import type { MembershipCard } from '@prisma/client';
import { prisma } from '@/lib/db';
import { env } from '@/lib/env';
import { ensureFontConfig } from '@/lib/fonts';
import { recordAudit } from '@/lib/audit';
import { STORAGE_FOLDERS, buildStorageKey, putObject } from '@/lib/storage';
import { encryptBuffer, randomToken } from '@/lib/crypto';
import { formatDate } from '@/lib/utils';
import { tiers } from '@/lib/i18n/ar';
import { recordStoredFile, retirePreviousFiles } from './files';

const CARD_WIDTH = 1012;
const CARD_HEIGHT = 638;
const MM_TO_PT = 2.834_645_669;
const CARD_MM = { width: 85.6, height: 54 };

export type CardRenderInput = {
  fullName: string;
  membershipNo: string;
  tier: string;
  issuedAt: Date;
  expiresAt: Date;
  status: string;
  verifyUrl: string;
};

export type CardAssets = { png: Buffer; pdf: Buffer };

let logoPromise: Promise<string> | null = null;

async function logoDataUri(): Promise<string> {
  if (!logoPromise) {
    logoPromise = fs
      .readFile(path.join(process.cwd(), 'public', 'brand', 'logo-mark-light.png'))
      .then((buffer) => `data:image/png;base64,${buffer.toString('base64')}`)
      .catch(() => '');
  }
  return logoPromise;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function statusLabel(status: string): string {
  return status === 'ACTIVE' ? 'نشطة' : status === 'EXPIRED' ? 'منتهية' : 'ملغاة';
}

async function qrDataUri(value: string, width: number): Promise<string> {
  const buffer = await QRCode.toBuffer(value, {
    type: 'png',
    width,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: { dark: '#0B0F0D', light: '#FFFFFF' },
  });
  return `data:image/png;base64,${buffer.toString('base64')}`;
}

async function frontSvg(input: CardRenderInput): Promise<string> {
  const logo = await logoDataUri();
  const qr = await qrDataUri(input.verifyUrl, 420);
  const name = escapeXml(truncate(input.fullName, 30));
  const tierLabel = escapeXml(tiers[input.tier] ?? input.tier);
  const issued = escapeXml(formatDate(input.issuedAt));
  const expires = escapeXml(formatDate(input.expiresAt));
  const number = escapeXml(input.membershipNo);
  const status = escapeXml(statusLabel(input.status));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0F5132"/>
      <stop offset="52%" stop-color="#0B0F0D"/>
      <stop offset="100%" stop-color="#062718"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#C8A24A" stop-opacity="0.15"/>
      <stop offset="50%" stop-color="#C8A24A" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#C8A24A" stop-opacity="0.15"/>
    </linearGradient>
  </defs>
  <rect width="${CARD_WIDTH}" height="${CARD_HEIGHT}" fill="url(#bg)"/>
  <circle cx="1000" cy="-40" r="250" fill="#C8A24A" opacity="0.10"/>
  <circle cx="30" cy="670" r="230" fill="#3D8F68" opacity="0.22"/>
  <rect x="24" y="24" width="${CARD_WIDTH - 48}" height="${CARD_HEIGHT - 48}" rx="20" fill="none" stroke="#C8A24A" stroke-opacity="0.45" stroke-width="2"/>
  <rect x="24" y="24" width="${CARD_WIDTH - 48}" height="4" rx="2" fill="url(#gold)"/>

  <image href="${logo}" x="${CARD_WIDTH - 64 - 104}" y="52" width="104" height="104" opacity="0.95"/>
  <text x="${CARD_WIDTH - 64 - 124}" y="104" font-family="Cairo" font-size="28" font-weight="700" fill="#F8F6F0" text-anchor="end">حركة التحرير وحماية السيادة</text>
  <text x="${CARD_WIDTH - 64 - 124}" y="140" font-family="Cairo" font-size="18" fill="#C8A24A" text-anchor="end">ولاية الجزيرة</text>

  <text x="${CARD_WIDTH - 64}" y="256" font-family="Cairo" font-size="46" font-weight="700" fill="#FFFFFF" text-anchor="end">${name}</text>
  <text x="${CARD_WIDTH - 64}" y="296" font-family="Cairo" font-size="24" fill="#C8A24A" text-anchor="end">${tierLabel}</text>

  <text x="${CARD_WIDTH - 64}" y="362" font-family="Cairo" font-size="16" fill="#9BA79F" text-anchor="end">رقم العضوية</text>
  <text x="${CARD_WIDTH - 64}" y="398" font-family="Cairo" font-size="30" fill="#F8F6F0" text-anchor="end">${number}</text>

  <text x="${CARD_WIDTH - 64}" y="462" font-family="Cairo" font-size="18" fill="#E4E8E4" text-anchor="end">الإصدار: ${issued}   |   الانتهاء: ${expires}</text>

  <rect x="${CARD_WIDTH - 64 - 190}" y="492" width="190" height="42" rx="21" fill="#C8A24A" fill-opacity="0.16" stroke="#C8A24A" stroke-opacity="0.6"/>
  <text x="${CARD_WIDTH - 64 - 95}" y="520" font-family="Cairo" font-size="19" fill="#F4E9CB" text-anchor="middle">الحالة: ${status}</text>

  <rect x="64" y="382" width="172" height="172" rx="18" fill="#FFFFFF"/>
  <image href="${qr}" x="76" y="394" width="148" height="148"/>
  <text x="64" y="586" font-family="Cairo" font-size="14" fill="#9BA79F" text-anchor="start">امسح الرمز للتحقق</text>
  <text x="${CARD_WIDTH - 64}" y="612" font-family="Cairo" font-size="13" fill="#6BAF8B" text-anchor="end">${escapeXml(input.verifyUrl.replace(/^https?:\/\//, ''))}</text>
</svg>`;
}

async function backSvg(input: CardRenderInput): Promise<string> {
  const logo = await logoDataUri();
  const qr = await qrDataUri(input.verifyUrl, 360);
  const number = escapeXml(input.membershipNo);
  const lines = [
    'هذه البطاقة شخصية وغير قابلة للتحويل.',
    'تُستخدم للتحقق من العضوية فقط ولا تمنح أي صلاحيات سياسية.',
    'تُلغى البطاقة عند انتهاء العضوية أو مخالفة الشروط.',
    'لا تحتوي البطاقة على رقم الهوية الوطنية أو بيانات اتصال.',
  ];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}">
  <rect width="${CARD_WIDTH}" height="${CARD_HEIGHT}" fill="#F8F6F0"/>
  <rect x="0" y="0" width="14" height="${CARD_HEIGHT}" fill="#0F5132"/>
  <rect x="14" y="0" width="4" height="${CARD_HEIGHT}" fill="#C8A24A" opacity="0.75"/>
  <circle cx="960" cy="80" r="180" fill="#0F5132" opacity="0.06"/>

  <image href="${logo}" x="${CARD_WIDTH - 64 - 84}" y="52" width="84" height="84" opacity="0.9"/>
  <text x="${CARD_WIDTH - 168}" y="86" font-family="Cairo" font-size="26" font-weight="700" fill="#0B0F0D" text-anchor="end">شروط استخدام البطاقة</text>
  <text x="${CARD_WIDTH - 168}" y="116" font-family="Cairo" font-size="16" fill="#4A5750" text-anchor="end">حركة التحرير وحماية السيادة — ولاية الجزيرة</text>

  ${lines
    .map(
      (line, index) =>
        `<text x="${CARD_WIDTH - 64}" y="${196 + index * 46}" font-family="Cairo" font-size="19" fill="#22302A" text-anchor="end">• ${escapeXml(line)}</text>`,
    )
    .join('\n  ')}

  <rect x="56" y="404" width="150" height="150" rx="16" fill="#FFFFFF" stroke="#E4E8E4"/>
  <image href="${qr}" x="66" y="414" width="130" height="130"/>
  <text x="56" y="590" font-family="Cairo" font-size="13" fill="#4A5750" text-anchor="start">tahriraljazira.sd</text>

  <text x="${CARD_WIDTH - 64}" y="452" font-family="Cairo" font-size="15" fill="#4A5750" text-anchor="end">رقم العضوية</text>
  <text x="${CARD_WIDTH - 64}" y="484" font-family="Cairo" font-size="22" fill="#0B0F0D" text-anchor="end">${number}</text>
  <text x="${CARD_WIDTH - 64}" y="532" font-family="Cairo" font-size="14" fill="#4A5750" text-anchor="end">للتحقق امسح رمز QR أو افتح رابط التحقق.</text>
  <text x="${CARD_WIDTH - 64}" y="584" font-family="Cairo" font-size="13" fill="#6BAF8B" text-anchor="end">${escapeXml(input.verifyUrl.replace(/^https?:\/\//, ''))}</text>
</svg>`;
}

async function renderPng(svg: string, width: number, height: number): Promise<Buffer> {
  await ensureFontConfig();
  return sharp(Buffer.from(svg), { density: 288 }).resize(width, height).png({ compressionLevel: 9 }).toBuffer();
}

export async function renderCardAssets(input: CardRenderInput): Promise<CardAssets> {
  const [front, back] = await Promise.all([frontSvg(input), backSvg(input)]);
  const [frontPng, backPng] = await Promise.all([
    renderPng(front, CARD_WIDTH, CARD_HEIGHT),
    renderPng(back, CARD_WIDTH, CARD_HEIGHT),
  ]);
  const [frontHi, backHi] = await Promise.all([
    renderPng(front, CARD_WIDTH * 2, CARD_HEIGHT * 2),
    renderPng(back, CARD_WIDTH * 2, CARD_HEIGHT * 2),
  ]);

  const pdf = await PDFDocument.create();
  for (const image of [frontHi, backHi]) {
    const embedded = await pdf.embedPng(image);
    const page = pdf.addPage([CARD_MM.width * MM_TO_PT, CARD_MM.height * MM_TO_PT]);
    page.drawImage(embedded, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
  }
  pdf.setTitle(`بطاقة عضوية — ${input.membershipNo}`);
  pdf.setProducer('Tahrir Al-Jazira');

  return { png: frontPng, pdf: Buffer.from(await pdf.save()) };
}

export function cardVerifyUrl(verifyCode: string): string {
  return `${env.appUrl}/verify/${verifyCode}`;
}

export function cardRenderInput(
  card: MembershipCard,
  member: { fullName: string; membershipNo: string; tier: string },
): CardRenderInput {
  return {
    fullName: member.fullName,
    membershipNo: member.membershipNo,
    tier: member.tier,
    issuedAt: card.issuedAt,
    expiresAt: card.expiresAt,
    status: card.status,
    verifyUrl: cardVerifyUrl(card.verifyCode),
  };
}

export async function issueCardForMember(
  memberId: string,
  actor: { id: string; role: string },
  meta: { ip?: string | null; userAgent?: string | null } = {},
): Promise<MembershipCard> {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    include: { verification: true, card: true },
  });
  if (!member) throw new Error('MEMBER_NOT_FOUND');

  const plan = await prisma.membershipPlan.findUnique({ where: { tier: member.tier } });
  const approvedCardPayment = member.tier === 'SUPPORTER'
    ? await prisma.payment.findFirst({
        where: { memberId, purpose: 'CARD', status: 'APPROVED', expectedAmount: 50_000 },
        select: { id: true },
      })
    : null;
  if (!plan?.includesCard && !approvedCardPayment) throw new Error('CARD_PAYMENT_REQUIRED');
  if (member.verification?.status !== 'APPROVED') throw new Error('IDENTITY_NOT_APPROVED');
  if (member.tierExpiresAt && member.tierExpiresAt.getTime() < Date.now()) throw new Error('TIER_EXPIRED');

  if (member.card?.status === 'ACTIVE') return member.card;

  const expiresAt = member.tierExpiresAt ?? new Date(Date.now() + 30 * 86_400_000);
  const verifyCode = randomToken(24);

  const input: CardRenderInput = {
    fullName: member.fullName,
    membershipNo: member.membershipNo,
    tier: member.tier,
    issuedAt: new Date(),
    expiresAt,
    status: 'ACTIVE',
    verifyUrl: cardVerifyUrl(verifyCode),
  };

  const assets = await renderCardAssets(input);
  const pdfKey = buildStorageKey(STORAGE_FOLDERS.membershipCards, 'pdf');
  const pngKey = buildStorageKey(STORAGE_FOLDERS.membershipCards, 'png');
  await putObject(pdfKey, encryptBuffer(assets.pdf), 'application/pdf');
  await putObject(pngKey, encryptBuffer(assets.png), 'image/png');

  const card = await prisma.$transaction(async (tx) => {
    const saved = await tx.membershipCard.upsert({
      where: { memberId },
      create: {
        memberId,
        cardNumber: member.membershipNo,
        verifyCode,
        status: 'ACTIVE',
        issuedAt: new Date(),
        expiresAt,
        pdfKey,
        pngKey,
      },
      update: {
        cardNumber: member.membershipNo,
        verifyCode,
        status: 'ACTIVE',
        issuedAt: new Date(),
        expiresAt,
        pdfKey,
        pngKey,
      },
    });
    await retirePreviousFiles(tx, { memberId, fileType: 'MEMBERSHIP_CARD' });
    await recordStoredFile(tx, {
      memberId,
      fileType: 'MEMBERSHIP_CARD',
      fileName: `${member.membershipNo}.pdf`,
      fileKey: pdfKey,
      fileSize: assets.pdf.length,
      mimeType: 'application/pdf',
    });
    await recordStoredFile(tx, {
      memberId,
      fileType: 'MEMBERSHIP_CARD',
      fileName: `${member.membershipNo}.png`,
      fileKey: pngKey,
      fileSize: assets.png.length,
      mimeType: 'image/png',
    });
    await tx.notification.create({
      data: {
        memberId,
        title: 'تم إصدار بطاقتك الإلكترونية',
        body: 'يمكنك الآن تحميل بطاقتك بصيغة PDF أو PNG من لوحة العضو.',
      },
    });
    return saved;
  });

  await recordAudit({
    actorId: actor.id,
    actorRole: actor.role,
    action: 'CARD_ISSUED',
    targetType: 'MembershipCard',
    targetId: card.id,
    details: { memberId, cardNumber: card.cardNumber },
    ...meta,
  });

  return card;
}

export async function getCardForMember(memberId: string) {
  return prisma.membershipCard.findUnique({ where: { memberId } });
}

export type PublicCardVerification = {
  name: string;
  membershipNo: string;
  tier: string;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  expiresAt: Date;
};

export async function verifyCardCode(code: string): Promise<PublicCardVerification | null> {
  if (!code || code.length < 20) return null;
  const card = await prisma.membershipCard.findUnique({
    where: { verifyCode: code },
    include: { member: { select: { fullName: true, membershipNo: true, tier: true } } },
  });
  if (!card) return null;

  const effectiveStatus =
    card.status === 'ACTIVE' && card.expiresAt.getTime() < Date.now() ? 'EXPIRED' : card.status;

  const parts = card.member.fullName.trim().split(/\s+/).filter(Boolean);
  const name = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1]}` : (parts[0] ?? '—');

  return {
    name,
    membershipNo: card.member.membershipNo,
    tier: card.member.tier,
    status: effectiveStatus,
    expiresAt: card.expiresAt,
  };
}
