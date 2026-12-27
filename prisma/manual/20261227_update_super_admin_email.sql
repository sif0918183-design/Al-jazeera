-- Manual, guarded production change.
-- Review this file before running it. It changes only the existing SUPER_ADMIN email
-- and the public contact.email setting; it does not create/delete members or reset credentials.
BEGIN;

DO $$
DECLARE
  admin_count integer;
  admin_id text;
  previous_email text;
  target_email constant text := 'altahreer.sd@gmail.com';
BEGIN
  SELECT count(*) INTO admin_count
  FROM public."Member"
  WHERE role = 'SUPER_ADMIN'::"Role";

  IF admin_count <> 1 THEN
    RAISE EXCEPTION
      'Expected exactly one SUPER_ADMIN account; found %. No changes applied.',
      admin_count;
  END IF;

  SELECT id, email INTO admin_id, previous_email
  FROM public."Member"
  WHERE role = 'SUPER_ADMIN'::"Role"
  FOR UPDATE;

  IF EXISTS (
    SELECT 1
    FROM public."Member"
    WHERE lower(email) = lower(target_email)
      AND id <> admin_id
  ) THEN
    RAISE EXCEPTION
      'Target email already belongs to another member. No changes applied.';
  END IF;

  IF lower(previous_email) <> lower(target_email) THEN
    UPDATE public."Member"
    SET email = target_email,
        "updatedAt" = now()
    WHERE id = admin_id;

    INSERT INTO public."AuditLog" (
      id, "actorId", "actorRole", action, "targetType", "targetId",
      details, "createdAt"
    ) VALUES (
      'email-change-' || substr(md5(random()::text || clock_timestamp()::text), 1, 24),
      admin_id,
      'SUPER_ADMIN'::"Role",
      'ADMIN_EMAIL_CHANGED',
      'Member',
      admin_id,
      jsonb_build_object('previousEmail', previous_email, 'newEmail', target_email),
      now()
    );
  END IF;

  INSERT INTO public."SiteSetting" (key, value, "updatedBy", "updatedAt")
  VALUES ('contact.email', target_email, admin_id, now())
  ON CONFLICT (key) DO UPDATE
    SET value = EXCLUDED.value,
        "updatedBy" = EXCLUDED."updatedBy",
        "updatedAt" = now();
END $$;

COMMIT;
