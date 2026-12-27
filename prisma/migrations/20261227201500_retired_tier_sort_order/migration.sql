-- Keep the retired historical tier out of the active plan ordering.
UPDATE "MembershipPlan"
SET "sortOrder" = 0
WHERE "tier" = 'ORGANIZED';
