-- Preserve historical ORGANIZED enum/payment references while retiring the public plan.
CREATE TYPE "PaymentPurpose" AS ENUM ('MEMBERSHIP', 'CARD');

ALTER TABLE "Payment"
ADD COLUMN "purpose" "PaymentPurpose" NOT NULL DEFAULT 'MEMBERSHIP';

-- Existing members in the retired tier keep their accounts, expiry dates, cards and payment history.
UPDATE "Member"
SET "tier" = 'ACTIVE'
WHERE "tier" = 'ORGANIZED';

UPDATE "MembershipPlan"
SET "nameAr" = 'فئة سابقة',
    "priceSdg" = 0,
    "durationDays" = NULL,
    "includesCard" = false,
    "benefits" = ARRAY[]::TEXT[],
    "active" = false
WHERE "tier" = 'ORGANIZED';

UPDATE "MembershipPlan"
SET "nameAr" = 'عضو عام',
    "priceSdg" = 0,
    "durationDays" = NULL,
    "includesCard" = false,
    "benefits" = ARRAY['حساب عضو', 'استطلاعات الرأي', 'التطوع في اللجان', 'النشرة البريدية']::TEXT[],
    "active" = true,
    "sortOrder" = 1
WHERE "tier" = 'SUPPORTER';

UPDATE "MembershipPlan"
SET "nameAr" = 'عضو فعال',
    "priceSdg" = 20000,
    "durationDays" = 30,
    "includesCard" = true,
    "benefits" = ARRAY['دعوات الفعاليات', 'قنوات تواصل خاصة', 'أولوية التدريب', 'أولوية المشاركة في الأنشطة']::TEXT[],
    "active" = true,
    "sortOrder" = 2
WHERE "tier" = 'ACTIVE';

UPDATE "MembershipPlan"
SET "nameAr" = 'راعي مؤسسي',
    "priceSdg" = 100000,
    "durationDays" = 30,
    "includesCard" = true,
    "benefits" = ARRAY['دعم مشاريع الحركة', 'تقارير الأثر', 'دعوات مختارة']::TEXT[],
    "active" = true,
    "sortOrder" = 3
WHERE "tier" = 'INSTITUTIONAL_SPONSOR';
