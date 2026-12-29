# مواصفات تنفيذ موقع حركة التحرير وحماية السيادة – ولاية الجزيرة (الإصدار 2)

> **تعليمات للوكيل (AI Agent):** أنت مهندس برمجيات أول ومصمم واجهات. نفّذ هذا المشروع كاملاً وفق هذا الملف. اقرأ الملف كله قبل كتابة أي كود. اعمل على مراحل (القسم 19)، وبعد كل مرحلة شغّل الاختبارات وتأكد من نجاح البناء قبل الانتقال للتالية. عند وجود غموض، اختر الحل الأبسط والأكثر أماناً ودوّنه في `DECISIONS.md`. **لا تخترع محتوى سياسياً أو وقائع أو اقتباسات** (انظر القسم 13).

---

## 1. معلومات المشروع

| البند | القيمة |
|---|---|
| الاسم الرسمي | حركة التحرير وحماية السيادة – ولاية الجزيرة |
| تاريخ التأسيس | أكتوبر 2024م |
| المؤسس والقائد | د. موسى بكري الحاج عبدالله |
| الطبيعة | موقع سياسي وتنظيمي + نظام عضوية إلكتروني |
| اللغة الأساسية | العربية (RTL) |
| لغة إضافية | الإنجليزية (اختيارية، المرحلة 6) |
| الشعار (صورة) | https://i.ibb.co/Q3B567R1/FB-IMG-1749219641691.jpg |
| الشعار النصي | الجزيرة… أرض وكرامة |
| النطاق | https://tahriraljazira.sd |

**ملاحظة الشعار:** حمّل صورة الشعار وخزّنها محلياً في `public/brand/logo-original.jpg` ولا تعتمد على الرابط الخارجي في الإنتاج. أنشئ منها نسخاً (PNG شفاف إن أمكن، 192/512 للأيقونات، og-image 1200×630). إن كانت الجودة منخفضة فاترك مكاناً سهل الاستبدال (`public/brand/logo.svg|png`) وأبلغ بذلك في README.

## 2. الأهداف

1. عرض هوية الحركة ورؤيتها وبرنامجها بشكل احترافي يضاهي المواقع الحزبية الحديثة.
2. نشر البيانات والأخبار الرسمية (مع رقم البيان وتاريخه وملف PDF).
3. تسجيل الأعضاء وإدارة العضويات والاشتراكات.
4. استقبال الدفع البنكي اليدوي عبر بنكك ومراجعته إدارياً.
5. التحقق من الهوية (صورة شخصية + إثبات شخصية) بأعلى درجات الحماية.
6. إصدار بطاقة عضوية إلكترونية (PDF/PNG) قابلة للتحقق عبر QR.
7. استقبال طلبات التطوع.
8. لوحة إدارة بصلاحيات أدوار وسجل تدقيق كامل.

## 3. التقنيات (ثابتة، لا تستبدلها)

- Next.js 15+ (App Router) · TypeScript (`strict: true`) · Tailwind CSS (مع دعم RTL عبر logical properties: `ms-`, `me-`, `ps-`, `pe-`, `start`, `end`)
- Prisma + PostgreSQL
- Auth.js (Credentials + Email) — **اختر Auth.js وليس Clerk** لتجنب الاعتماد على خدمة خارجية
- Zod (تحقق الخادم) · React Hook Form (النماذج) · Server Actions
- تخزين الملفات: Cloudflare R2 أو S3 (حاوية **خاصة** بالكامل)
- توليد البطاقة: `@react-pdf/renderer` أو PDFKit للـ PDF، و`sharp` أو `satori` للـ PNG، و`qrcode` للـ QR
- بريد: Resend (أو Brevo)
- Rate limiting: Upstash Redis أو بديل مبني على PostgreSQL
- مراقبة: Sentry · تحليلات: Plausible (مفضّل للخصوصية) أو Vercel Analytics
- اختبارات: Vitest (وحدات) + Playwright (مسارات E2E)
- جودة: ESLint + Prettier + `tsc --noEmit` في CI (GitHub Actions)
- النشر: Vercel أو VPS عبر Docker (وفّر `Dockerfile` و`docker-compose.yml` للتطوير)

## 4. قواعد التنفيذ الإلزامية

**عامة**
- App Router فقط، TypeScript في كل الملفات، كود وتعليقات وأسماء متغيرات بالإنجليزية، ونصوص الواجهة بالعربية في ملفات ترجمة/ثوابت منفصلة (`lib/i18n/ar.ts`) وليس مبعثرة في المكونات.
- `<html lang="ar" dir="rtl">` افتراضياً.
- الجوال أولاً (Mobile-first)، والأداء والأمان أولوية.

**أمان**
- كل Server Action وكل Route Handler يتحقق من: (1) المصادقة، (2) الدور/الصلاحية، (3) ملكية المورد (العضو لا يرى إلا بياناته)، (4) صحة المدخلات بـ Zod على الخادم. لا تثق بأي بيانات من العميل (بما فيها `memberId`, `tier`, `amount`).
- لا تُحمَّل `passwordHash` أو مفاتيح الملفات الخام إلى مكونات العميل أبداً (استخدم DTOs/`select` صريحة).
- كلمات المرور بـ Argon2id (أو bcrypt بتكلفة ≥ 12).
- مفاتيح الملفات الحساسة لا تُعرض إلا عبر روابط موقّعة قصيرة العمر (≤ 5 دقائق) تُولَّد بعد فحص الصلاحية وتُسجَّل في `AuditLog`.
- لا يُخزَّن رقم الهوية الوطنية إطلاقاً (لا في قاعدة البيانات ولا على البطاقة). نخزّن نوع الهوية والاسم كما في الهوية فقط.
- وثّق كل قرار مراجعة: من، متى، ما القرار، السبب.

## 5. هيكل المشروع

```text
tahrir-aljazira/
  app/
    (public)/ page.tsx, about, program, news, news/[slug], statements,
              statements/[slug], membership, volunteer, support, contact,
              privacy, terms, verify/[code]
    (auth)/   login, register, verify-email, forgot-password, reset-password
    dashboard/ page, profile, membership, payment, identity, card, notifications, privacy
    admin/    page, members, applications, payments, identity, cards,
              content, volunteers, settings, reports, audit-log
    api/      files/[id]/route.ts (رابط موقّع), cards/[id]/download, health
    not-found.tsx, error.tsx, sitemap.ts, robots.ts, manifest.ts
  components/ layout, ui, forms, cards, admin
  lib/ auth.ts, db.ts, storage.ts, validation/, rbac.ts, rate-limit.ts,
       audit.ts, i18n/ar.ts, utils.ts
  server/services/ membership.ts, payment.ts, identity.ts, card.ts, email.ts
  actions/ auth.ts, membership.ts, payment.ts, identity.ts, card.ts, content.ts, volunteer.ts
  prisma/ schema.prisma, seed.ts, migrations/
  tests/ unit/, e2e/
  public/brand/
  .github/ workflows/ci.yml, copilot-instructions.md
  AGENTS.md  DECISIONS.md  README.md  .env.example
```

## 6. حالات العضوية (تصحيح مهم)

التصميم السابق دمج حالة الدفع والهوية والبطاقة في enum واحد، مما يسبب تعارضات عند الترقية والتجديد. **استخدم حالات منفصلة لكل مسار:**

- `Member.accountStatus`: `PENDING_EMAIL_VERIFICATION | ACTIVE | SUSPENDED | DELETION_REQUESTED`
- `Member.tier` + `Member.tierExpiresAt`: الفئة الحالية وانتهاؤها
- `Payment.status`: `UNDER_REVIEW | APPROVED | REJECTED | CANCELLED`
- `IdentityVerification.status`: `UNDER_REVIEW | APPROVED | REJECTED`
- `MembershipCard.status`: `ACTIVE | EXPIRED | REVOKED`

أما «الحالة الإجمالية» المعروضة للعضو (مثل: بانتظار مراجعة الدفع، أكمل بيانات البطاقة، بانتظار مراجعة الهوية، البطاقة صادرة) فتُشتق في دالة `getMembershipProgress(member)` في `server/services/membership.ts` ولا تُخزَّن.

## 7. مخطط Prisma (مصحّح ومكتمل)

```prisma
generator client { provider = "prisma-client-js" }
datasource db { provider = "postgresql"; url = env("DATABASE_URL") }

enum Role { MEMBER MEMBERSHIP_ADMIN FINANCE_ADMIN CONTENT_EDITOR VOLUNTEER_ADMIN SUPER_ADMIN }
enum Tier { SUPPORTER ORGANIZED ACTIVE INSTITUTIONAL_SPONSOR }
enum AccountStatus { PENDING_EMAIL_VERIFICATION ACTIVE SUSPENDED DELETION_REQUESTED }
enum ReviewStatus { UNDER_REVIEW APPROVED REJECTED }
enum PaymentStatus { UNDER_REVIEW APPROVED REJECTED CANCELLED }
enum CardStatus { ACTIVE EXPIRED REVOKED }

model Member {
  id            String   @id @default(cuid())
  membershipNo  String   @unique            // TJ-YYYY-NNNNNN (يُولَّد داخل transaction)
  fullName      String
  email         String   @unique
  emailVerified DateTime?
  phone         String   @unique            // بصيغة E.164 (+249...)
  passwordHash  String
  nationality   String
  birthDate     DateTime
  currentState  String
  originState   String
  profession    String
  interests     String[]
  role          Role     @default(MEMBER)
  tier          Tier     @default(SUPPORTER)
  tierExpiresAt DateTime?
  accountStatus AccountStatus @default(PENDING_EMAIL_VERIFICATION)
  consentAt     DateTime                    // الموافقة على الخصوصية والشروط
  failedLogins  Int      @default(0)
  lockedUntil   DateTime?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  payments      Payment[]
  verification  IdentityVerification?
  card          MembershipCard?
  notifications Notification[]
  volunteer     VolunteerApplication[]
}

model MembershipPlan {            // الأسعار قابلة للتعديل من لوحة الإدارة
  tier         Tier    @id
  nameAr       String
  priceSdg     Int                // 0 للمجانية
  durationDays Int?    @default(30)   // null = بلا انتهاء
  includesCard Boolean @default(false)
  benefits     String[]
  active       Boolean @default(true)
  sortOrder    Int     @default(0)
}

model SiteSetting {               // بيانات بنكك وغيرها (ليست ثابتة في الكود)
  key       String   @id          // bank.name, bank.accountNumber, bank.beneficiary, contact.email ...
  value     String
  updatedBy String?
  updatedAt DateTime @updatedAt
}

model Payment {
  id              String   @id @default(cuid())
  memberId        String
  member          Member   @relation(fields: [memberId], references: [id])
  tier            Tier
  expectedAmount  Int                 // من MembershipPlan وقت الطلب (لقطة)
  transferAmount  Int                 // ما أدخله العضو
  transferDate    DateTime
  referenceNo     String?
  memberNote      String?
  currency        String   @default("SDG")
  bankSnapshot    Json                // اسم البنك/الحساب/المستفيد وقت الطلب
  receiptKey      String              // مفتاح ملف خاص (وليس رابطاً عاماً)
  receiptHash     String              // SHA-256 لمنع إعادة استخدام نفس الإشعار
  status          PaymentStatus @default(UNDER_REVIEW)
  reviewedById    String?
  reviewNote      String?
  reviewedAt      DateTime?
  createdAt       DateTime @default(now())
  @@index([memberId, status])
  @@unique([receiptHash])
}

model IdentityVerification {
  id            String   @id @default(cuid())
  memberId      String   @unique
  member        Member   @relation(fields: [memberId], references: [id])
  photoKey      String?             // قد تُحذف بعد انتهاء مدة الاحتفاظ
  idDocKey      String?
  idType        String              // هوية وطنية / جواز / رخصة ...
  fullNameOnId  String
  consentAt     DateTime
  status        ReviewStatus @default(UNDER_REVIEW)
  rejectReason  String?
  reviewedById  String?
  reviewedAt    DateTime?
  purgeAfter    DateTime?           // اختياري: يُستخدم فقط إن فعّلت الإدارة الحذف التلقائي (انظر القسم 15)
  createdAt     DateTime @default(now())
}

model MembershipCard {
  id         String   @id @default(cuid())
  memberId   String   @unique
  member     Member   @relation(fields: [memberId], references: [id])
  cardNumber String   @unique
  verifyCode String   @unique        // رمز عشوائي طويل غير قابل للتخمين (≥ 128 bit)
  status     CardStatus @default(ACTIVE)
  issuedAt   DateTime @default(now())
  expiresAt  DateTime
  pdfKey     String?
  pngKey     String?
}

model NewsPost {
  id String @id @default(cuid()); title String; slug String @unique
  excerpt String; content String; coverImage String?
  type String; publishedAt DateTime?; createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Statement {
  id String @id @default(cuid()); statementNo String @unique   // رقم البيان الرسمي
  title String; slug String @unique; content String
  pdfUrl String?; issuedAt DateTime; publishedAt DateTime?
  createdAt DateTime @default(now())
}

model Event {
  id String @id @default(cuid()); title String; description String
  location String; startsAt DateTime; endsAt DateTime?
  coverImage String?; createdAt DateTime @default(now())
}

model VolunteerApplication {
  id String @id @default(cuid()); memberId String
  member Member @relation(fields: [memberId], references: [id])
  committee String; skills String[]; motivation String
  status ReviewStatus @default(UNDER_REVIEW)
  reviewedById String?; createdAt DateTime @default(now())
}

model AuditLog {
  id String @id @default(cuid()); actorId String; actorRole Role
  action String            // PAYMENT_APPROVED, ID_VIEWED, CARD_ISSUED, ...
  targetType String; targetId String
  details Json; ip String?; userAgent String?
  createdAt DateTime @default(now())
  @@index([targetType, targetId]); @@index([actorId, createdAt])
}

model Notification {
  id String @id @default(cuid()); memberId String
  member Member @relation(fields: [memberId], references: [id])
  title String; body String; readAt DateTime?
  createdAt DateTime @default(now())
}
// أضف جداول Auth.js (Account/Session/VerificationToken) حسب الحاجة.
```

## 8. فئات العضوية

تُقرأ من جدول `MembershipPlan` (قابلة للتعديل من لوحة الإدارة دون تعديل الكود). القيم الابتدائية في `seed.ts`:

| الفئة | السعر الشهري | التفعيل | البطاقة | المزايا |
|---|---:|---|:--:|---|
| عضو داعم | مجاني | فوري بعد تأكيد البريد | لا | حساب، بيانات، استطلاعات، تطوع |
| عضو منظم | 5,000 ج.س | بعد اعتماد الدفع | نعم | بطاقة إلكترونية، فعاليات، قنوات خاصة |
| عضو فعال | 10,000 ج.س | بعد اعتماد الدفع | نعم | مزايا المنظم + أولوية التدريب والأنشطة |
| راعٍ مؤسسي | 50,000 ج.س | بعد اعتماد الدفع | نعم | دعم المشاريع، تقارير الأثر، دعوات مختارة |

**قرارات توضيحية:**
- العضو الداعم (المجاني) لا يحصل على بطاقة ولا يحتاج رفع هوية؛ يمكنه الترقية في أي وقت.
- مدة الاشتراك قابلة للتعديل لكل فئة من لوحة الإدارة (الافتراضي 30 يوماً، ويمكن تركها فارغة لعدم الانتهاء). لا يوجد تخفيض تلقائي للفئة: عند الانتهاء يظهر للعضو تنبيه «انتهى اشتراكك» ويمكنه التجديد برفع إشعار دفع جديد، وللإدارة تمديد الاشتراك يدوياً. التجديد لا يتطلب إعادة التحقق من الهوية.
- الترقية بين الفئات المدفوعة مسموحة؛ يدفع العضو سعر الفئة الجديدة كاملاً (المحاسبة الجزئية خارج النطاق).
- **لا تمنح أي صلاحيات سياسية أو تنظيمية مقابل الدفع**؛ الفئات تعطي مزايا خدمية فقط. اكتب هذا صراحة في صفحة العضوية.

## 9. تدفق العضوية

1. الزائر يضغط «انضم الآن» ← يسجل حساباً (نموذج متعدد الخطوات على الجوال).
2. يتلقى رابط/رمز تحقق على البريد ويؤكده ← تُفعَّل العضوية الداعمة فوراً.
3. من لوحة العضو يختار «ترقية العضوية» ← يرى بيانات الحساب البنكي (من `SiteSetting`).
4. يحوّل المبلغ ثم يرفع: صورة الإشعار، المبلغ، التاريخ، رقم المرجع (اختياري)، ملاحظات (اختياري).
5. تظهر الحالة «بانتظار مراجعة الإدارة» ويصل الطلب لمسؤول مالي.
6. عند الاعتماد: `Payment=APPROVED`، `tier` و`tierExpiresAt` يُحدَّثان، إشعار للعضو، ويظهر زر «أكمل بيانات البطاقة» (إن لم يكن موثَّق الهوية مسبقاً).
7. يرفع الصورة الشخصية وإثبات الشخصية ويؤكد الموافقة على معالجة البيانات ← «بانتظار مراجعة الهوية».
8. مسؤول العضوية يراجع (تطابق الاسم والصورة، وضوح المستند) ← اعتماد أو رفض مع سبب.
9. عند الاعتماد تُصدر البطاقة تلقائياً ويستطيع العضو تحميل PDF أو PNG.
10. عند الرفض (دفع أو هوية) يرى العضو السبب ويستطيع إعادة الرفع.

كل انتقال حالة يتم داخل `prisma.$transaction` مع كتابة `AuditLog` وإنشاء `Notification` وإرسال بريد.

## 10. الدفع عبر بنكك

بيانات الحساب تُقرأ من `SiteSetting` (قيمها الابتدائية في seed):

- البنك: بنكك · رقم الحساب: 3214582 · المستفيد: حركة التحرير وحماية السيادة – ولاية الجزيرة · العملة: جنيه سوداني · الطريقة: تحويل يدوي.

**قواعد الدفع:**
- الحقول إلزامية: صورة الإشعار (JPG/PNG/WebP/PDF، ≤ 5MB)، المبلغ، تاريخ التحويل. اختيارية: المرجع، الملاحظات.
- احسب `receiptHash` وارفض الإشعار المكرر.
- لا يوجد أكثر من طلب `UNDER_REVIEW` لنفس العضو في الوقت نفسه.
- يعرض المراجع المبلغ المتوقع بجانب المبلغ المُدخل ويحذّر عند الاختلاف.
- فصل الصلاحيات: **المسؤول المالي** يعتمد الدفع، و**مسؤول العضوية** يعتمد الهوية؛ ولا يعتمد شخص واحد (غير SUPER_ADMIN) الاثنين لنفس العضو.
- حالات تعرض للعضو: بانتظار رفع الإشعار · بانتظار المراجعة · تم تأكيد الدفع · مرفوض (مع السبب).

## 11. التحقق من الهوية

صفحة «أكمل بيانات البطاقة الإلكترونية» تتطلب: صورة شخصية واضحة، صورة إثبات الشخصية، نوع الهوية، الاسم كما في الهوية، وتأكيد الموافقة على معالجة البيانات لغرض التحقق فقط.

**ضوابط رفع الملفات (إلزامية):**
- تحقق من النوع الفعلي بقراءة الـ magic bytes وليس الامتداد فقط، وحدّ الحجم (≤ 5MB)، وأعد تسمية الملف بمعرّف عشوائي.
- أزل بيانات EXIF (خصوصاً GPS) من الصور قبل التخزين.
- الرفع عبر رابط موقّع مباشر للحاوية الخاصة أو عبر الخادم؛ والحاوية بلا قراءة عامة.
- فحص البرمجيات الخبيثة إن أمكن (ClamAV أو خدمة معادلة) وإلا دوّن ذلك في README كتوصية.

**واجهة المراجعة:** عرض الصورتين جنباً إلى جنب (روابط موقّعة)، بيانات العضو بجانبهما، أزرار اعتماد/رفض مع قائمة أسباب جاهزة + ملاحظة حرة، وكل فتح لصورة يُسجَّل في `AuditLog` بالفعل `ID_VIEWED`.

## 12. البطاقة الإلكترونية

**المحتوى:** الشعار، اسم الحركة، اسم العضو، رقم العضوية، الفئة، تاريخ الإصدار والانتهاء، الحالة (نشطة)، QR، رابط التحقق. **بدون** رقم الهوية الوطنية، وبدون الهاتف أو البريد أو تاريخ الميلاد. (الصورة الشخصية على البطاقة اختيارية ومُعطَّلة افتراضياً؛ فعّلها بإعداد في لوحة الإدارة.)

**القياسات:** 85.6 × 54 مم (نسبة 1.586)، وجهان (أمامي/خلفي)، PDF بدقة طباعة، وPNG بدقة 1012×638 كحد أدنى. دعم كامل للعربية في PDF (خط عربي مضمّن مثل Cairo أو Noto Naskh Arabic مع تشكيل/ربط صحيح للحروف واتجاه RTL، واختبره بصرياً).

**التحقق:** QR يشير إلى `https://tahriraljazira.sd/verify/{verifyCode}` حيث `verifyCode` رمز عشوائي طويل (وليس `TJ-2026-000123` القابل للتخمين). صفحة التحقق عامة وتعرض فقط: الاسم (يمكن اختصاره: الاسم الأول + الأخير)، رقم العضوية، الفئة، الحالة (نشطة/منتهية/ملغاة)، وتاريخ الانتهاء. أضف rate limiting عليها و`noindex`.

**رقم العضوية:** `TJ-{السنة}-{رقم تسلسلي من 6 خانات}` يُولَّد داخل transaction (sequence أو جدول عدّاد) لمنع التكرار.

مثال:
```text
حركة التحرير وحماية السيادة – ولاية الجزيرة
الاسم: محمد أحمد | رقم العضوية: TJ-2026-000123
الفئة: عضو منظم | الإصدار: 27 نوفمبر 2026 | الانتهاء: 27 ديسمبر 2026
الحالة: نشطة            [QR Code]
```

## 13. الصفحات والمحتوى

**قاعدة المحتوى:** لا تؤلّف نصوصاً سياسية أو تاريخية أو إحصاءات أو اقتباسات منسوبة لأشخاص. استخدم محتوى مؤقتاً واضح الوسم مثل `[سيُستبدل بنص الحركة الرسمي]` في ملف `content/placeholders.ts`، وعند الحاجة اكتب نصاً محايداً مبنياً فقط على المعلومات الواردة في القسم 1. كل ما يخص الرؤية والرسالة والبرنامج والقيادة يأتي من الحركة لاحقاً عبر لوحة الإدارة.

**الرئيسية:** Hero (شعار + اسم + الشعارين) · أزرار «انضم الآن / ادعم الحركة / اقرأ بياناتنا» · ملخص الرؤية · أحدث البيانات · أحدث الأخبار · أحدث الفعاليات · فئات العضوية باختصار · دعوة للانضمام · تذييل كامل.

**من نحن:** التعريف · الرسالة · الرؤية · السياق والدوافع · القيادة.
**البرنامج السياسي:** المبادئ · الاستراتيجية · الالتزامات · الأولويات.
**الأخبار والبيانات:** قوائم مع بحث وتصفية وترقيم صفحات · صفحات تفاصيل · تحميل البيان PDF · مشاركة (Open Graph) · رقم البيان وتاريخه.
**العضوية:** شرح الفئات والأسعار (من قاعدة البيانات) · الحقوق والواجبات · شرح طريقة الدفع · تأكيد أن الدفع لا يمنح صلاحيات سياسية · أسئلة شائعة.
**التطوع، ادعم الحركة، اتصل بنا** (نموذج مع حماية من السبام وrate limit)، **الخصوصية، الشروط، 404، صفحة خطأ.**
**لوحة العضو:** شريط تقدّم العضوية (مشتق) · الفئة الحالية وتاريخ انتهائها · المدفوعات وحالاتها · رفع إشعار الدفع · رفع الهوية · تحميل البطاقة · الإشعارات · تعديل الملف · طلب حذف البيانات وتصدير بياناتي.
**لوحة الإدارة:** لوحة معلومات (عدّادات + قوائم الانتظار) · الأعضاء (بحث/تصفية/تعليق) · مراجعة الدفع · مراجعة الهوية · البطاقات (إصدار/إلغاء/إعادة إصدار) · المحتوى (محرر نصوص آمن للأخبار والبيانات والصفحات) · التطوع · الإعدادات (الأسعار وبيانات الحساب البنكي) · التقارير (CSV) · سجل التدقيق.

## 14. الصلاحيات (RBAC)

| الدور | الصلاحيات |
|---|---|
| SUPER_ADMIN | كل شيء، إدارة الأدوار والإعدادات |
| MEMBERSHIP_ADMIN | مراجعة الهوية، إصدار/إلغاء البطاقات، عرض الأعضاء |
| FINANCE_ADMIN | مراجعة الدفع، الاشتراكات، تقارير مالية |
| CONTENT_EDITOR | الأخبار والبيانات والفعاليات والصفحات |
| VOLUNTEER_ADMIN | اللجان وطلبات التطوع |

طبّق ذلك في `lib/rbac.ts` كمصفوفة `can(role, permission)` وليس بفحوص متفرقة. إنشاء أول SUPER_ADMIN يتم عبر سكربت seed بمتغيرات بيئة. **أمان الإدارة:** مصادقة ثنائية (TOTP) إلزامية لكل الأدوار الإدارية، وانتهاء جلسة قصير، ومسار `/admin` مستثنى من الفهرسة.

## 15. الأمان والخصوصية

الحركة سياسية في بيئة حساسة، وبيانات الأعضاء وانتماءاتهم تُعدّ بيانات شديدة الحساسية. طبّق مبدأ **أقل قدر من البيانات** مع إبقاء الإجراءات عملية وبسيطة:

- HTTPS دائماً + HSTS + رؤوس أمان: CSP صارمة، `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`.
- Rate limiting على: الدخول، التسجيل، إعادة تعيين كلمة المرور، رفع الملفات، التحقق من البطاقة، نموذج الاتصال. قفل مؤقت للحساب بعد محاولات فاشلة.
- حماية CSRF (Server Actions توفّر جزءاً منها؛ تأكد من فحص الـ origin) وتعقيم أي HTML يدخله المحررون (DOMPurify أو Markdown آمن).
- **ملفات الهوية:** تُخزَّن في حاوية خاصة مشفّرة، وتبقى محفوظة ما دامت العضوية قائمة. تُحذف عند طلب العضو حذف بياناته، أو يدوياً من الإدارة. أضف في الإعدادات خياراً اختيارياً (معطّل افتراضياً) للحذف التلقائي بعد مدة تحددها الإدارة.
- لا تعرض صور الهوية أو الإشعارات في أي صفحة عامة أو في الـ HTML المُولَّد مسبقاً أو في الـ cache.
- لا تُسجّل بيانات شخصية أو ملفات في Sentry/اللوجات (فعّل scrubbing).
- حق العضو في: تصدير بياناته، وطلب حذفها (يُنفَّذ خلال مهلة محددة وتُجهَّل السجلات المالية بدل حذفها إن لزم).
- نسخ احتياطي يومي مشفّر لقاعدة البيانات مع اختبار استعادة موثّق في README.
- فحص الاعتمادات (`npm audit`/Dependabot) في CI.
- صفحة الخصوصية يجب أن توضح بالضبط: ما يُجمع، لماذا، من يصل إليه، مدة الاحتفاظ، وكيف يُحذف. اكتب مسودة ويُراجعها مختص قانوني قبل الإطلاق.

## 16. التصميم والتجربة (UI/UX)

**الاتجاه البصري:** موقع حزبي حديث، رصين، قوي، ومناسب للجمهور السوداني؛ بعيد عن القوالب العامة الجاهزة. استخلص الألوان الأساسية من الشعار الرسمي (استخرج لوحة ألوانه وعرّفها كمتغيرات في `tailwind.config`: primary, secondary, accent, surface, ink) مع التأكد من تباين WCAG AA.

- **الخطوط:** عربية عالية الجودة عبر `next/font`: عناوين (Noto Kufi Arabic أو Cairo ExtraBold) ونص (IBM Plex Sans Arabic أو Tajawal/Noto Naskh للقراءة الطويلة). لا تستخدم خطوط نظام فقط.
- **المبدأ:** مساحات بيضاء سخية، تسلسل واضح للعناوين، شبكات مرنة، بطاقات بزوايا مدوّرة معتدلة، أيقونات متسقة (lucide)، حركات خفيفة تحترم `prefers-reduced-motion`.
- **الرئيسية:** Hero بصري قوي (صورة/نمط مستوحى من أرض الجزيرة الزراعية والنيلين دون استخدام صور محمّلة بحقوق)، شعار الحركة بحجم بارز، CTA رئيسي واحد واضح.
- **النماذج:** خطوات قصيرة على الجوال، رسائل خطأ عربية واضحة تحت الحقل، حقل الهاتف بصيغة سودانية (+249) مع تحقق، أرقام لاتينية وعربية مقبولة وتُوحَّد عند الحفظ.
- **اللوحات:** الجداول تتحول إلى بطاقات على الجوال؛ حالات ملوّنة (Badges) مع نص وليس لون فقط.
- **إمكانية الوصول:** WCAG 2.1 AA، تنقل بالكيبورد، `aria-*` صحيحة، نصوص بديلة، حجم نص قابل للتكبير.
- **الوضع الداكن:** اختياري (المرحلة 6).
- **الأداء:** استهدف Lighthouse ≥ 90 على الجوال؛ `next/image`، تحميل كسول، صفحات عامة مولّدة ساكنة مع ISR، ولا مكتبات ثقيلة بلا حاجة.
- **SEO:** metadata عربية لكل صفحة، Open Graph/Twitter cards، `sitemap.xml`، `robots.txt` (يستثني `/admin` و`/dashboard` و`/verify`)، بيانات منظمة (Organization, NewsArticle).
- **اتصال ضعيف:** الموقع يجب أن يعمل جيداً على شبكات بطيئة (حجم صفحات صغير، صور مضغوطة، رفع ملفات بإعادة محاولة ومؤشر تقدم)، وتوفير PWA manifest بسيط.

## 17. متغيرات البيئة (`.env.example`)

```env
DATABASE_URL=
AUTH_SECRET=              # (NEXTAUTH_SECRET في الإصدارات القديمة)
AUTH_URL=
APP_URL=https://tahriraljazira.sd
S3_ACCESS_KEY=
S3_SECRET_KEY=
S3_BUCKET=
S3_REGION=
S3_ENDPOINT=
FILE_ENCRYPTION_KEY=      # لتشفير ملفات الهوية على مستوى التطبيق
RESEND_API_KEY=
EMAIL_FROM=
RATE_LIMIT_REDIS_URL=
SENTRY_DSN=
SEED_SUPER_ADMIN_EMAIL=
SEED_SUPER_ADMIN_PASSWORD=
```
> `QR_SECRET` أُلغي لأن التحقق يعتمد على `verifyCode` عشوائي مخزَّن في قاعدة البيانات.

## 18. ملف `.github/copilot-instructions.md` وملف `AGENTS.md`

أنشئ الملفين بنفس المحتوى التالي:

```md
# Project rules — Tahrir Al-Jazira website
- Next.js App Router + TypeScript (strict) + Tailwind (RTL, logical properties) + Prisma + PostgreSQL.
- UI text is Arabic and lives in lib/i18n/ar.ts; code/comments in English.
- Every Server Action/Route Handler: authenticate → authorize (lib/rbac.ts) → check ownership → validate with Zod.
- Never send passwordHash, file keys, or sensitive fields to client components; use explicit select/DTOs.
- Sensitive files only via short-lived signed URLs after permission check; log access to AuditLog.
- Never store or print national ID numbers. Card shows no ID number.
- Every state change in a prisma.$transaction + AuditLog + Notification.
- Prices and bank details come from DB (MembershipPlan, SiteSetting), never hardcoded.
- Do not invent political content; use placeholders marked clearly.
- Add/maintain tests for each flow; run lint, typecheck, tests before finishing a task.
```

## 19. مراحل التنفيذ (نفّذ بالترتيب، وقف عند نهاية كل مرحلة وشغّل الاختبارات)

1. **الأساس:** إنشاء المشروع، Tailwind RTL، الخطوط، نظام التصميم والمكونات، Prisma + migrations + seed، CI، Docker للتطوير.
2. **الصفحات العامة:** الرئيسية، من نحن، البرنامج، العضوية، الأخبار والبيانات (قراءة من DB)، الاتصال، الخصوصية، الشروط، SEO.
3. **المصادقة:** التسجيل، تأكيد البريد، الدخول، استعادة كلمة المرور، rate limiting، RBAC، لوحة العضو الأساسية.
4. **الدفع:** صفحة الدفع، رفع الإشعار الآمن، مراجعة المسؤول المالي، الترقية والإشعارات.
5. **الهوية والبطاقة:** رفع الهوية، مراجعة الهوية، توليد رقم العضوية، QR، PDF/PNG، صفحة التحقق العامة، الانتهاء والتجديد.
6. **الإدارة والمحتوى:** لوحة الإدارة الكاملة، محرر المحتوى، التطوع، الإعدادات، التقارير، سجل التدقيق، 2FA للإدارة، الإنجليزية والوضع الداكن (اختياري).
7. **التحصين والنشر:** رؤوس الأمان، مراجعة أمنية ذاتية وفق القسم 15، اختبارات E2E الكاملة، تحسين الأداء، README ودليل نشر واستعادة النسخ الاحتياطي.

## 20. معايير القبول (Definition of Done)

- مسارات E2E ناجحة: تسجيل ← تأكيد بريد ← دفع ← مراجعة مالية ← هوية ← مراجعة ← بطاقة ← تحقق QR ← انتهاء/تجديد ← رفض وإعادة رفع.
- اختبارات تثبت: عضو لا يصل لبيانات عضو آخر، ودور غير مخوّل لا ينفذ أي Action إداري، ولا يمكن فتح ملف حساس بدون رابط موقّع صالح.
- `tsc`, `eslint`, `vitest`, `playwright`, `next build` كلها تنجح.
- Lighthouse للجوال: أداء ≥ 90، وصولية ≥ 95، SEO ≥ 95 على الصفحات العامة.
- لا أسرار في المستودع، و`.env.example` محدّث.
- لا نصوص إنجليزية ظاهرة في الواجهة العربية، ولا عناصر مكسورة في RTL.

## 21. المخرجات المطلوبة

مشروع Next.js كامل · مخطط Prisma وmigrations وseed · صفحات عامة كاملة · نظام مصادقة · نظام عضوية · دفع يدوي · رفع ملفات آمن · مراجعة إدارية · تحقق هوية · بطاقة PDF/PNG + QR · لوحة إدارة · مسودة سياسة الخصوصية والشروط (تُراجع قانونياً) · ملفات نشر (Dockerfile, CI, دليل نشر) · `README.md` و`DECISIONS.md` و`AGENTS.md` · اختبارات.

## 22. ملاحظات نهائية

- لا تستخدم Google Forms كنظام أساسي، ولا تعتمد على فيسبوك مصدراً وحيداً للمحتوى.
- انقل كل بيان رسمي للموقع مع رقمه وتاريخه وملف PDF.
- العضوية الأساسية مجانية، والاشتراكات المدفوعة اختيارية، **والعضوية منفصلة عن الدعم المالي ولا تمنح صلاحيات سياسية.**
- اجعل لوحة الإدارة بسيطة وواضحة.
