# موقع حركة التحرير وحماية السيادة – ولاية الجزيرة

موقع رسمي عربي (RTL) مبني على Next.js App Router، يشمل: صفحات تعريفية، عضوية مسجّلة، تأكيد بريد، دفع يدوي بمراجعة مالية، تحقق هوية، بطاقة عضوية إلكترونية (PNG/PDF + QR وصفحة تحقق عامة)، لوحة عضو، لوحة إدارة بصلاحيات مفصّلة، تطوع، نموذج اتصال، خصوصية وتصدير/حذف بيانات، ومصادقة ثنائية إلزامية للإدارة.

> **مهم:** لا يحتوي المشروع على أي محتوى سياسي جاهز. البيانات والبرنامج والبيانات الصحفية كلها عناصر نائبة واضحة (placeholders) يجب أن تستبدلها الحركة بنصوصها الرسمية من لوحة الإدارة.

---

## 1. المكدّس التقني

| الطبقة | التقنية |
| --- | --- |
| الواجهة | Next.js 15 (App Router, RSC) · React 19 · TypeScript (strict) · Tailwind CSS 3 (RTL) |
| قاعدة البيانات | PostgreSQL + Prisma (مخطط + migrations + seed) |
| المصادقة | Auth.js v5 (بيانات دخول) + TOTP (`otplib`) + argon2 |
| الملفات | تخزين خاص S3/R2 مع تشفير AES‑256‑GCM قبل الرفع، وروابط موقّعة قصيرة العمر |
| البطاقة | SVG → PNG عبر `sharp`، وPDF عبر `pdf-lib`، وQR عبر `qrcode` |
| البريد | Resend (مع سقوط آمن إلى طباعة الرسالة في الطرفية أثناء التطوير) |
| الاختبارات | Vitest (وحدات) + Playwright (جاهز للتوسعة) |

## 2. التشغيل محلياً

### الخيار الأسرع: Docker

```bash
cp .env.example .env.local   # ثم عدّل القيم
docker compose up --build
docker compose exec web npx prisma migrate deploy
docker compose exec web npm run db:seed
```

### التشغيل اليدوي

```bash
npm install
cp .env.example .env.local     # عدّل DATABASE_URL و AUTH_SECRET و FILE_ENCRYPTION_KEY
npx prisma migrate dev         # ينشئ الجداول
npm run db:seed                # الفئات والإعدادات؛ المسؤول والبيانات التجريبية اختياريان
npm run dev                    # http://localhost:3000
```

### تهيئة المسؤول والبيانات التجريبية

- لا توجد بيانات دخول افتراضية للمسؤول. لإنشاء أول مسؤول في بيئة تطوير، اضبط `SEED_SUPER_ADMIN_EMAIL` و`SEED_SUPER_ADMIN_PASSWORD` صراحة قبل تشغيل seed.
- إذا كان هناك مسؤول أعلى بالفعل، يحافظ seed على الحساب الموجود ولا ينشئ مسؤولاً مكرراً.
- بيانات العضو التجريبي والدفع والهوية والبطاقة لا تُنشأ إلا عند ضبط `SEED_DEMO_DATA=true`، وخارج بيئة الإنتاج فقط.
- لا تشغّل seed على قاعدة الإنتاج. تغيير بريد المدير الحالي يتم عبر SQL يدوي محروس في `prisma/manual/20261227_update_super_admin_email.sql` بعد مراجعة الملف.

> فعّل المصادقة الثنائية للمسؤول من `/dashboard/security`. لا يمكن الدخول إلى `/admin` قبل تفعيلها.

## 3. متغيرات البيئة

| المتغير | إلزامي | الوصف |
| --- | --- | --- |
| `DATABASE_URL` | نعم | اتصال PostgreSQL للتطبيق (يفضّل `?sslmode=require` في الإنتاج؛ على Supabase استخدم منفذ التجميع 6543 مع `&pgbouncer=true`) |
| `DIRECT_URL` | نعم | اتصال مباشر غير مجمَّع تستخدمه الترحيلات (`prisma migrate`)؛ على Supabase منفذ الجلسة 5432 |
| `AUTH_SECRET` | نعم | سرّ الجلسات — `openssl rand -base64 32` |
| `AUTH_URL` | نعم | عنوان الموقع كما يراه المتصفح |
| `APP_URL` | نعم | العنوان العام المستخدم في روابط التحقق وQR والبريد |
| `FILE_ENCRYPTION_KEY` | نعم في الإنتاج | 32 بايت hex أو base64، أو عبارة مرور لا تقل عن 32 حرفاً (تُشتق بـ SHA-256). المفضّل `openssl rand -hex 32`. **الرفع يفشل مغلقاً إن غاب** |
| `S3_BUCKET` / `S3_ACCESS_KEY` / `S3_SECRET_KEY` / `S3_REGION` / `S3_ENDPOINT` | نعم في الإنتاج | حاوية **خاصة** على Cloudflare R2 (أو أي خدمة متوافقة مع S3). القيم لا تُحفظ في المستودع إطلاقاً. بدونها يُستخدم تخزين محلي على القرص — غير صالح على Vercel |
| `IMAGEKIT_URL_ENDPOINT` / `IMAGEKIT_PUBLIC_KEY` / `IMAGEKIT_PRIVATE_KEY` | نعم لإدارة المحتوى بالصور | صور الأخبار والبيانات وأقسام الصفحات وفرص العمل. الرابط العام `https://ik.imagekit.io/ns1fb5uyd` افتراضي؛ المفتاح الخاص يُستخدم على الخادم فقط لرفع الصور |
| `RESEND_API_KEY` / `EMAIL_FROM` | مستحسن | إرسال رسائل التحقق والإشعارات؛ يجب أن يكون نطاق المرسل موثقاً لدى Resend |
| `CONTACT_EMAIL` | نعم للإنتاج | صندوق استقبال رسائل نموذج الاتصال؛ الافتراضي `altahreer.sd@gmail.com` |
| `RATE_LIMIT_REDIS_URL` / `RATE_LIMIT_REDIS_TOKEN` | مُستحسن في الإنتاج | Upstash Redis مشترك. عند غيابه يُستخدم حدّ محلي لكل نسخة؛ وعند ضبطه ثم تعذّر الاتصال تُرفض العمليات المحدودة (fail-closed) بدلاً من تجاوز الحد |
| `SEED_SUPER_ADMIN_EMAIL` / `SEED_SUPER_ADMIN_PASSWORD` | عند الـ seed | حساب المسؤول الأول |
| `SEED_DEMO_DATA` | اختياري للتطوير | `true` لإنشاء بيانات تجريبية خارج الإنتاج فقط |

استعادة حساب مسؤول مقفول: `ADMIN_EMAIL=... ADMIN_PASSWORD='...' npm run db:reset-admin` (يغيّر كلمة المرور ويفتح القفل فقط، دون أي بيانات تجريبية).

## 4. النشر على Vercel

1. **قاعدة البيانات:** أنشئ PostgreSQL مُداراً (Neon / Supabase / Vercel Postgres) واحصل على سلسلة اتصال فيها `sslmode=require`.
2. **استيراد المستودع:** Vercel → *Add New Project* → اختر المستودع. إطار العمل يُكتشف تلقائياً (Next.js)، وأمر البناء هو `npm run build` (يتضمن `prisma generate`).
3. **متغيرات البيئة:** أضف في *Settings → Environment Variables* كل ما في الجدول أعلاه (Production وPreview). استخدم `APP_URL=https://<نطاقك>`.
4. **التخزين:** أنشئ حاوية R2/S3 **خاصة** وأضف مفاتيحها. نظام ملفات Vercel للقراءة فقط، لذا **لا يعمل** التخزين المحلي هناك.
5. **ترحيل المخطط:** نفّذ ترحيلات Prisma المعتمدة فقط بعد مراجعتها. لا تشغّل `db:seed` على الإنتاج. ملفات `prisma/manual/` يراجعها المسؤول وتُنفّذ منفصلة بعد الموافقة:
   ```bash
   DATABASE_URL="postgresql://…" npx prisma migrate deploy
   ```
6. **النشر:** اضغط *Deploy*. بعد أول نشر تحقق من `/api/health`، وتأكد من وجود متغيرات Redis والبريد والتخزين.
7. **النطاق والشعار:** أضف النطاق من *Settings → Domains*، ثم استبدل ملفات `public/brand/` بالشعار عالي الجودة عند توفره، وأعد النشر.
8. **حماية النشر (Preview):** إن كانت *Deployment Protection* مفعّلة فلن تعمل روابط المعاينة إلا بعضوية الفريق؛ لاختبار آلي أضف *Protection Bypass for Automation*.

### تخزين الملفات على Cloudflare R2

- الحاوية الخاصة: `tahrir-aljazira-files`، ولا تُفتح للعامة ولا يُستخدم رابط عام لأي كائن.
- المجلدات (بادئات المفاتيح) داخل الحاوية: `payment-receipts`، `profile-photos`، `identity-documents`، `membership-cards`، `media`، `documents`.
- `S3_ENDPOINT` = `https://<account-id>.r2.cloudflarestorage.com` و`S3_REGION` = `auto`، والمفتاحان من R2 API Token بصلاحية Object Read & Write على هذه الحاوية فقط.
- كل كائن يُشفَّر على مستوى التطبيق (AES-256-GCM) قبل الرفع، ويُقرأ فقط عبر `/api/files/<key>?token=…` برمز موقّع عمره 5 دقائق، بعد التحقق من الجلسة والصلاحية أو ملكية العضو للملف.
- قاعدة البيانات تحفظ البيانات الوصفية فقط في جدول `StoredFile` (العضو، النوع، الاسم، المفتاح، الحجم، نوع MIME، وقت الرفع، من رفعه، الحالة، من راجعه ومتى). لا تُخزَّن أي بايتات ملفات في PostgreSQL.
- قبل أول نشر: أنشئ الحاوية والمجلدات من لوحة Cloudflare، ثم `npx prisma migrate deploy` لإنشاء جدول `StoredFile`.

### صور المحتوى على ImageKit

- تُرفع صور الأخبار والبيانات وأقسام الصفحات وفرص العمل إلى ImageKit من لوحة الإدارة، وتُخزَّن في القاعدة كمسار فقط (`/tahrir/news/…`، `/tahrir/statements/…`، `/tahrir/pages/…`، `/tahrir/jobs/…`).
- الرابط العام للصور: `https://ik.imagekit.io/ns1fb5uyd`، ويُبنى رابط العرض في الخادم مع تحويلات جاهزة (قص وتصغير) عبر `imagekitUrl()` في `lib/imagekit.ts`.
- مفاتيح ImageKit: Private API Key من *Developer Options → API Keys*. تُضاف إلى Vercel كمتغيرات بيئة (Production وPreview). عند غيابها يظهر في النموذج «خدمة الصور غير مهيأة» ولا يُحفظ المحتوى بصورة ناقصة.
- مستندات الهوية وإيصالات الدفع تبقى على R2 الخاص؛ لا تُرفع إطلاقاً إلى حاوية ImageKit العامة.
- للصور الخارجية يُضاف المضيف إلى `images.remotePatterns` وإلى `img-src` في `next.config.ts`. ImageKit مُضاف مسبقاً.

### توليد سلاسل الاتصال من رابط المشروع (بدون ترميز يدوي)

مفاتيح `SUPABASE_ANON_KEY` و`SUPABASE_SERVICE_ROLE_KEY` تخصّ واجهة REST في Supabase، ولا تصلح لاتصال PostgreSQL. Prisma يحتاج سلسلة اتصال قاعدة البيانات، وكلمة مرورها هي كلمة مرور *قاعدة البيانات* (Project Settings → Database)، لا كلمة دخول حسابك.

للتبسيط، يولّد المشروع السلسلتين من رابط المشروع وكلمة المرور، مع ترميز الأحرف الخاصة تلقائياً:

```
SUPABASE_URL=https://<ref>.supabase.co SUPABASE_DB_PASSWORD='<كلمة مرور القاعدة>' npm run db:url
```

- يكتب `DATABASE_URL` (منفذ 6543، `pgbouncer=true`) و`DIRECT_URL` (منفذ 5432) في `.env.local` بصلاحية 600، ولا يطبعهما في الطرفية.
- `SUPABASE_DB_REGION` اختياري (الافتراضي `aws-1-eu-west-1`) ويجب أن يطابق عنقود مشروعك.
- انسخ السطرين من `.env.local` إلى متغيرات Vercel يدوياً؛ لا تُلصقهما في محادثة ولا في Git.
- على Vercel يكفي `DATABASE_URL` وقت التشغيل؛ `DIRECT_URL` مطلوب لأوامر الترحيل فقط.

### إن كانت قاعدة البيانات على Supabase

- من لوحة Supabase: *Connect* → انسخ سلسلة **Transaction pooler** للمنفذ `6543` واستخدمها في `DATABASE_URL` مع إضافة `&pgbouncer=true`، وسلسلة **Session pooler** للمنفذ `5432` في `DIRECT_URL` (يستخدمها `prisma migrate` فقط).
- إن لم يعمل الاتصال برسالة `tenant/user … not found` فالمنطقة في اسم المضيف غير مطابقة: انسخ المضيف حرفياً من لوحة Supabase (مثلاً `aws-1-eu-west-1.pooler.supabase.com` بدل `aws-0-…`).
- كلمة المرور في السلسلة يجب أن تكون مُرمَّزة: `@` → `%40` و`#` → `%23` و`/` → `%2F`.
- الترحيلات تُنفَّذ محلياً بـ `DIRECT_URL`، والتطبيق على Vercel يستخدم `DATABASE_URL` المجمَّعة.

> لا يوجد cron مطلوب: حالة البطاقة «منتهية» تُحسب وقت القراءة من تاريخ الانتهاء، والتجديد يرفع إشعار دفع جديداً دون إعادة التحقق من الهوية.

### بديل: VPS عبر Docker

```bash
docker build --target runner -t tahrir-aljazira .
docker run -d --env-file .env.production -p 3000:3000 tahrir-aljazira
```
ضع Nginx/Caddy أمام الحاوية مع HTTPS وHSTS.

## 5. الاختبارات والجودة

```bash
npm run typecheck    # TypeScript
npm run lint         # ESLint
npm test             # Vitest (42 اختباراً: تشفير، صلاحيات، تحقق، ملفات، بطاقة)
npm run build        # بناء إنتاجي
```

CI في `.github/workflows/ci.yml` يشغّل: الترحيلات، الفحص النوعي، Lint، الاختبارات، البناء، و`npm audit`.

## 6. النسخ الاحتياطي والاستعادة

- **النسخ:** جدولة يومية مشفّرة، مثال:
  ```bash
  pg_dump "$DATABASE_URL" --format=custom --no-owner --file=backup-$(date +%F).dump
  age -r <مفتاحك العام> -o backup-$(date +%F).dump.age backup-$(date +%F).dump
  ```
  احتفظ بالنسخ خارج الخادم (R2/S3 مع تشفير من جهة العميل).
- **اختبار الاستعادة (شهرياً):** أنشئ قاعدة مؤقتة، ثم:
  ```bash
  createdb restore_test
  pg_restore --dbname=restore_test --no-owner backup-2026-01-01.dump
  DATABASE_URL=postgresql://…/restore_test npx prisma migrate status
  ```
  وتأكد من ظهور الأعضاء والمدفوعات والبطاقات، ثم احذف قاعدة الاختبار.
- **الملفات:** نسخ الحاوية (R2/S3) عبر *versioning* + دورة حياة. الملفات مشفّرة بمفتاح `FILE_ENCRYPTION_KEY`؛ **احتفظ بنسخة آمنة من المفتاح**، وفقدانه يعني فقدان القدرة على قراءة الوثائق.

## 7. ملاحظات أمنية وقيود معروفة

- **لا فحص فيروسات:** لا يوجد ClamAV في هذه النسخة؛ التوصية: ربط الرفع بفحص خارجي (ClamAV أو خدمة فحص) قبل الاعتماد النهائي.
- **مفتاح التشفير:** غيابه يوقف الرفع تماماً بدل تخزين ملفات غير مشفّرة.
- **الوثائق الشخصية:** لا تُخزَّن أرقام الهوية الوطنية إطلاقاً، ولا تظهر في البطاقة أو أي صفحة عامة. الوصول إليها عبر روابط موقّعة قصيرة العمر فقط، وكل وصول يُسجَّل في سجل التدقيق.
- **فصل الصلاحيات:** لا يعتمد المسؤول المالي والهوية لنفس العضو إلا `SUPER_ADMIN`؛ وكل اعتماد/رفض يُسجَّل مع السبب.
- **الخصوصية والشروط:** النصوص الحالية **مسودة** يجب مراجعتها قانونياً قبل الإطلاق.
- **الشعار:** الملفات في `public/brand/` مولّدة/منسوخة من الشعار المرفق بجودة محدودة؛ استبدلها بأصل عالي الدقة (`logo-original.jpg` ثم `npm run brand:assets`).
- **الوضع الداكن:** غير مفعّل (اختياري حسب المواصفات).

## 8. البنية

```
app/(public)/      الصفحات العامة: الرئيسية، من نحن، البرنامج، البيانات، الأخبار، العضوية، التطوع، الدعم، الاتصال، الخصوصية، الشروط، /verify
app/(auth)/        الدخول، التسجيل، تأكيد البريد
app/dashboard/     لوحة العضو: العضوية، الدفع، الهوية، البطاقة، الإشعارات، الملف، الأمان، الخصوصية
app/admin/         لوحة الإدارة: الأعضاء، المدفوعات، الهوية، البطاقات، المحتوى، التطوع، التقارير، الإعدادات، سجل التدقيق
app/api/           session · auth · files/[id] · cards/[id]/download · me/export · health
actions/           Server Actions (تحقق + صلاحيات + معاملات)
server/services/   منطق الأعمال: auth-tokens, membership, payment, identity, card, content, dashboard, email
lib/               db, auth, rbac, crypto, files, storage, validation, rate-limit, audit, i18n
prisma/            schema.prisma · migrations · seed.ts
content/           نصوص نائبة للبيانات والأخبار (تُستبدل من لوحة الإدارة)
tests/             اختبارات Vitest
```

قواعد العمل الملزمة للمساهمين والوكلاء في `AGENTS.md`، والقرارات التفسيرية في `DECISIONS.md`.
