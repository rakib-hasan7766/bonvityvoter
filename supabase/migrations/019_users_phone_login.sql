-- Add phone column to public.users for phone number + email login
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS phone text;

CREATE INDEX IF NOT EXISTS idx_users_phone
  ON public.users (phone)
  WHERE phone IS NOT NULL;

-- Backfill phone from auth.users metadata if present
UPDATE public.users u
SET phone = NULLIF(trim(COALESCE(au.raw_user_meta_data ->> 'phone', '')), '')
FROM auth.users au
WHERE u.id = au.id
  AND (u.phone IS NULL OR trim(u.phone) = '')
  AND NULLIF(trim(COALESCE(au.raw_user_meta_data ->> 'phone', '')), '') IS NOT NULL;

-- Sync phone from auth.users metadata on insert/update
CREATE OR REPLACE FUNCTION public.sync_user_phone_from_auth()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_phone text;
BEGIN
  v_phone := NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'phone', '')), '');
  IF v_phone IS NOT NULL THEN
    UPDATE public.users
    SET phone = v_phone
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_user_phone_from_auth ON auth.users;
CREATE TRIGGER trg_sync_user_phone_from_auth
  AFTER INSERT OR UPDATE OF raw_user_meta_data ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_user_phone_from_auth();

-- Public RPC (anon + authenticated): Resolve login email by normalized phone number
CREATE OR REPLACE FUNCTION public.resolve_login_email_by_phone(
  p_phone text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_digits text := regexp_replace(public.bn_to_en_digits(trim(COALESCE(p_phone, ''))), '[^0-9]', '', 'g');
  v_phone11 text;
  v_email text;
BEGIN
  IF length(v_digits) = 13 AND v_digits LIKE '8801%' THEN
    v_phone11 := '0' || substr(v_digits, 4);
  ELSIF length(v_digits) = 10 AND v_digits LIKE '1%' THEN
    v_phone11 := '0' || v_digits;
  ELSE
    v_phone11 := v_digits;
  END IF;

  IF length(v_phone11) <> 11 OR v_phone11 NOT LIKE '01%' THEN
    RETURN NULL;
  END IF;

  SELECT u.email INTO v_email
  FROM public.users u
  WHERE regexp_replace(public.bn_to_en_digits(COALESCE(u.phone, '')), '[^0-9]', '', 'g') IN (
    v_phone11,
    '88' || v_phone11,
    substr(v_phone11, 2)
  )
  LIMIT 1;

  IF v_email IS NOT NULL AND trim(v_email) <> '' THEN
    RETURN trim(v_email);
  END IF;

  -- Fallback: check auth.users metadata directly
  SELECT au.email INTO v_email
  FROM auth.users au
  WHERE regexp_replace(public.bn_to_en_digits(COALESCE(au.raw_user_meta_data ->> 'phone', '')), '[^0-9]', '', 'g') IN (
    v_phone11,
    '88' || v_phone11,
    substr(v_phone11, 2)
  )
  LIMIT 1;

  RETURN NULLIF(trim(COALESCE(v_email, '')), '');
END;
$$;

GRANT EXECUTE ON FUNCTION public.resolve_login_email_by_phone(text) TO anon, authenticated;
