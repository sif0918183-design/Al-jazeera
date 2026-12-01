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
- Client forms with a server action use `components/forms/PersistentForm` (not a bare `<form action>`), so a failed submission keeps what the member typed. React 19 clears the form after every action; do not remove the wrapper.
- Every admin route under `app/admin/*` is reachable from the sidebar — a link without a page is a bug.

## Verification commands
- `npm run typecheck && npm run lint && npm test` — fast gate (no DB needed for unit tests).
- `npm run build` — production build; must pass before pushing (Vercel builds the same way).
- Local DB: `npx prisma migrate deploy && npm run db:seed`, then `npm run dev` (port 3000).

## Deploy notes
- Target host is Vercel; `postinstall` runs `prisma generate`, `build` runs `prisma generate && next build`.
- Serverless filesystem is read-only: uploads require S3/R2 env vars, otherwise `.data/storage` is used (dev only).
- Migrations are not applied automatically; run `npx prisma migrate deploy` against the production database.
- `npm run db:url` builds `DATABASE_URL` (6543, pgbouncer) and `DIRECT_URL` (5432) from `SUPABASE_URL` + `SUPABASE_DB_PASSWORD` into `.env.local` (600) without printing them. `SUPABASE_DB_REGION` defaults to `aws-1-eu-west-1`.
- Files live in the private R2 bucket `tahrir-aljazira-files` (S3 API, `S3_REGION=auto`); bytes are AES-256-GCM encrypted and served only through `/api/files` signed links. No public URLs, no file bytes in Postgres.

## ملاحظات تشغيل

- لا تُضِف حزماً تعتمد على DOM (`jsdom`, `isomorphic-dompurify`) إلى مسار الخادم: فشل `require()` لوحدة ESM يظهر على Vercel فقط (ERR_REQUIRE_ESM) ويسقط صفحات `/admin` بـ 500. تنقية HTML تتم عبر `sanitize-html` في `lib/sanitize.ts`.

## المحتوى والصور (ImageKit)

- صور المحتوى العام (أخبار، بيانات، أقسام صفحات، فرص عمل) تُرفع إلى ImageKit وتُخزَّن في القاعدة كمسار فقط (`imageKey` / `coverImage`). لا تُخزَّن بايتات ولا روابط موقّعة.
- لبناء رابط عرض استخدم `imagekitUrl(key, 'w-600,h-352,fo-auto')` من `lib/imagekit.ts`؛ المكوّنات العامة تستخدم `<img>` مع `loading="lazy"` (المضيف في `images.remotePatterns` و`img-src`).
- الرفع يتم من إجراءات الخادم فقط عبر `uploadImage(file, folder)`؛ المجلدات في `IMAGEKIT_FOLDERS`. عند غياب `IMAGEKIT_PRIVATE_KEY` يرمي `IMAGEKIT_NOT_CONFIGURED` ويظهر نصه العربي في النموذج.
- ملفات الهوية والإيصالات لا تُرفع إلى ImageKit إطلاقاً: تبقى على R2 المشفّر عبر `/api/files`.
- صفحتا «من نحن» و«البرنامج» تقرآن `Page`/`PageSection`؛ عند غياب الأقسام تُعرض نصوص `content/placeholders.ts`. لا تكتب نصاً سياسياً من عندك.
- صفحة `/jobs` ديناميكية إلزامياً (`force-dynamic`)؛ عند فراغ القاعدة تُعرض `demoJobs` من `content/demo.ts` بدل صفحة فارغة.
- بعد أي تعديل محتوى من الإدارة يُستدعى `revalidatePath` للصفحة العامة المقابلة؛ أضِفه عند إنشاء مسارات محتوى جديدة.
- قبل أي تشخيص لخطأ 500 في `/admin`: افتح `/api/health` وتأكد أن `schema.state = ready`. إن كان `outdated` فالسبب ترحيلات غير مطبَّقة، والحل `npx prisma migrate deploy`.
- أخطاء Prisma لا تُترك تصل كـ 500: مرّرها على `describeDbFailure` وأعرض `DbFailureNotice` في الشاشة الإدارية.

