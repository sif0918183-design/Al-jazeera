/**
 * Seeds plans and settings. Accounts are provisioned only with explicit environment flags. No political content is seeded:
 * statements and news must be published by the movement itself.
 */
import { PrismaClient, type Role, type Tier } from '@prisma/client';
import { syncMembershipCounter } from '../server/services/membership';
import { describeDbFailure } from '../lib/db-errors';
import { hash } from '@node-rs/argon2';
import { randomBytes } from 'node:crypto';

const prisma = new PrismaClient();
const ARGON_OPTIONS = { memoryCost: 19456, timeCost: 2, parallelism: 1 };
const skipped: string[] = [];

/**
 * A database that is behind on migrations must not stop the critical seed
 * (plans, settings, admin account) — but it must be reported loudly.
 */
async function optionalStep(label: string, run: () => Promise<void>): Promise<void> {
  try {
    await run();
  } catch (error) {
    const failure = describeDbFailure(error);
    if (failure.kind !== 'schema') throw error;
    skipped.push(`${label} — ${failure.message} الخطوة المطلوبة: ${failure.hint}`);
  }
}

const plans: {
  tier: Tier;
  nameAr: string;
  priceSdg: number;
  durationDays: number | null;
  includesCard: boolean;
  benefits: string[];
  sortOrder: number;
}[] = [
  {
    tier: 'SUPPORTER',
    nameAr: 'عضو داعم',
    priceSdg: 0,
    durationDays: null,
    includesCard: false,
    benefits: ['حساب عضو كامل', 'استطلاعات الرأي', 'التطوع في اللجان', 'النشرة البريدية'],
    sortOrder: 1,
  },
  {
    tier: 'ORGANIZED',
    nameAr: 'عضو منظم',
    priceSdg: 5000,
    durationDays: 30,
    includesCard: true,
    benefits: ['بطاقة عضوية إلكترونية', 'دعوات الفعاليات', 'قنوات تواصل خاصة'],
    sortOrder: 2,
  },
  {
    tier: 'ACTIVE',
    nameAr: 'عضو فعال',
    priceSdg: 10000,
    durationDays: 30,
    includesCard: true,
    benefits: ['مزايا العضو المنظم', 'أولوية التدريب', 'أولوية المشاركة في الأنشطة'],
    sortOrder: 3,
  },
  {
    tier: 'INSTITUTIONAL_SPONSOR',
    nameAr: 'راعي مؤسسي',
    priceSdg: 50000,
    durationDays: 30,
    includesCard: true,
    benefits: ['دعم مشاريع الحركة', 'تقارير الأثر', 'دعوات مختارة'],
    sortOrder: 4,
  },
];

const settings: Record<string, string> = {
  'bank.name': 'بنك فيصل الإسلامي — فرع ودمدني',
  'bank.accountNumber': '3214582',
  'bank.beneficiary': 'حركة تحرير الجزيرة – السودان',
  'bank.currency': 'SDG',
  'bank.method': 'تحويل يدوي',
  'contact.email': 'altahreer.sd@gmail.com',
  'site.tagline': 'الجزيرة… أرض وكرامة',
  'site.slogan': 'الحقوق لا تُمنح… تُنتزع',
  'card.showPhoto': 'false',
  'identity.autoPurgeDays': '0',
};

async function upsertMember(input: {
  email: string;
  password: string;
  fullName: string;
  role: Role;
  tier: Tier;
  membershipNo: string;
  phone: string;
  resetPassword?: boolean;
}) {
  const passwordHash = await hash(input.password, ARGON_OPTIONS);
  return prisma.member.upsert({
    where: { email: input.email },
    create: {
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      phone: input.phone,
      membershipNo: input.membershipNo,
      nationality: 'سوداني',
      birthDate: new Date('1990-01-01'),
      currentState: 'الجزيرة',
      originState: 'الجزيرة',
      profession: 'غير محدد',
      interests: [],
      consentAt: new Date(),
      accountStatus: 'ACTIVE',
      emailVerified: new Date(),
      role: input.role,
      tier: input.tier,
      tierExpiresAt: input.tier === 'SUPPORTER' ? null : new Date(Date.now() + 30 * 86_400_000),
    },
    update: {
      role: input.role,
      accountStatus: 'ACTIVE',
      emailVerified: new Date(),
      tier: input.tier,
      // Re-seeding must not silently overwrite a password that the owner has
      // already changed; rotating it is an explicit opt-in.
      ...(input.resetPassword ? { passwordHash } : {}),
    },
  });
}

async function main() {
  for (const plan of plans) {
    await prisma.membershipPlan.upsert({
      where: { tier: plan.tier },
      update: { ...plan, active: true },
      create: { ...plan, active: true },
    });
  }

  for (const [key, value] of Object.entries(settings)) {
    await prisma.siteSetting.upsert({ where: { key }, update: {}, create: { key, value } });
  }

  // Jobs are seeded once so a re-run never duplicates them; admins edit them later.
  await optionalStep('فرص العمل', async () => {
    if ((await prisma.job.count()) > 0) return;
    await prisma.job.createMany({
      data: [
        {
          title: 'فرصة عمل في مجال التسويق',
          summary: 'فرصة عمل في مجال التسويق عبر منصة شريك. التفاصيل وشروط التقديم على صفحة الفرصة.',
          url: 'https://zoonasd.com/p/afraa-market.html',
          sortOrder: 1,
        },
        {
          title: 'فرصة عمل سائقين',
          summary: 'لكل من يملك مركبة: ركشة، سيارة صالون، شريحة، بوكس دبل كاب، في أي مكان في السودان في الولايات الآمنة.',
          url: 'https://tracka.zoonasd.com',
          sortOrder: 2,
        },
      ],
    });
  });

  const adminEmail = process.env.SEED_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_SUPER_ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const existingAdmin = await prisma.member.findFirst({
      where: { role: 'SUPER_ADMIN' },
      select: { id: true },
    });
    if (!existingAdmin) {
      const emailOwner = await prisma.member.findUnique({ where: { email: adminEmail }, select: { id: true } });
      if (emailOwner) throw new Error('Configured administrator email already belongs to a member.');
      await upsertMember({
        email: adminEmail,
        password: adminPassword,
        fullName: 'مسؤول النظام',
        role: 'SUPER_ADMIN',
        tier: 'SUPPORTER',
        membershipNo: 'TJ-2026-000001',
        phone: '+249900000001',
      });
    }
  } else {
    console.info('Administrator provisioning skipped: explicit seed credentials are required.');
  }

  if (process.env.SEED_DEMO_DATA === 'true' && process.env.NODE_ENV !== 'production') {
    const demo = await upsertMember({
      email: 'demo@example.com',
      password: 'Demo#Member2026',
      fullName: 'عضو تجريبي',
      role: 'MEMBER',
      tier: 'ORGANIZED',
      membershipNo: 'TJ-2026-000002',
      phone: '+249900000002',
    });
  
    await prisma.payment.upsert({
      where: { receiptHash: 'seed-demo-receipt' },
      create: {
        memberId: demo.id,
        tier: 'ORGANIZED',
        expectedAmount: 5000,
        transferAmount: 5000,
        currency: 'SDG',
        transferDate: new Date(Date.now() - 5 * 86_400_000),
        referenceNo: 'SEED-0001',
        receiptKey: 'seed/demo-receipt.png',
        receiptHash: 'seed-demo-receipt',
        bankSnapshot: { name: 'بنك فيصل الإسلامي', accountNumber: '3214582', beneficiary: 'حركة تحرير الجزيرة' },
        status: 'APPROVED',
        reviewedAt: new Date(),
        memberNote: 'طلب تجريبي',
      },
      update: { status: 'APPROVED' },
    });
  
    await prisma.identityVerification.upsert({
      where: { memberId: demo.id },
      create: {
        memberId: demo.id,
        idType: 'NATIONAL_ID',
        fullNameOnId: 'عضو تجريبي',
        status: 'APPROVED',
        consentAt: new Date(),
        reviewedAt: new Date(),
      },
      update: { status: 'APPROVED' },
    });
  
    await prisma.membershipCard.upsert({
      where: { memberId: demo.id },
      create: {
        memberId: demo.id,
        cardNumber: 'TJ-CARD-000002',
        verifyCode: randomBytes(24).toString('base64url'),
        status: 'ACTIVE',
        issuedAt: new Date(),
        expiresAt: new Date(Date.now() + 30 * 86_400_000),
      },
      update: { status: 'ACTIVE' },
    });
  
    const existingNotifications = await prisma.notification.count({ where: { memberId: demo.id } });
    if (existingNotifications === 0) {
      await prisma.notification.createMany({
        data: [
          { memberId: demo.id, title: 'تم اعتماد دفعتك', body: 'تم اعتماد دفعة فئة العضو المنظم وتحديث عضويتك.' },
          { memberId: demo.id, title: 'تم إصدار بطاقتك', body: 'بطاقتك الإلكترونية جاهزة للتحميل من لوحة العضو.' },
        ],
      });
    }
  
  }

  await syncMembershipCounter(prisma);


  if (skipped.length > 0) {
    console.warn('\n⚠️  قاعدة البيانات ناقصة الترحيلات، تخطّى الـ seed الخطوات التالية:');
    for (const item of skipped) console.warn(`   - ${item}`);
    console.warn('\nنفّذ: npx prisma migrate deploy  ثم أعد: npm run db:seed\n');
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
