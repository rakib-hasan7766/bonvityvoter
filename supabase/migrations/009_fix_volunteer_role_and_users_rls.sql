-- Migration 009: Allow 'volunteer' in users_role_check & guard_user_role_change + fix Super Admin / Admin visibility of all users

-- 1. Update users_role_check constraint to include 'volunteer'
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE public.users
  ADD CONSTRAINT users_role_check
  CHECK (role IN ('user', 'volunteer', 'manager', 'admin', 'super_admin'));

-- 2. Update guard_user_role_change() trigger function to allow 'volunteer'
CREATE OR REPLACE FUNCTION public.guard_user_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id uuid;
  v_actor_role text;
  v_remaining_super_admins integer;
BEGIN
  IF NEW.role IS NOT DISTINCT FROM OLD.role THEN
    RETURN NEW;
  END IF;

  IF NEW.role NOT IN ('user', 'volunteer', 'manager', 'admin', 'super_admin') THEN
    RAISE EXCEPTION 'Invalid role: %', NEW.role;
  END IF;

  v_actor_id := auth.uid();
  IF v_actor_id IS NULL OR current_setting('role', true) = 'service_role' THEN
    IF OLD.role = 'super_admin' AND NEW.role <> 'super_admin' THEN
      SELECT count(*) INTO v_remaining_super_admins
      FROM public.users
      WHERE role = 'super_admin' AND id <> OLD.id;

      IF v_remaining_super_admins = 0 THEN
        RAISE EXCEPTION 'Cannot demote the last super_admin';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  SELECT role INTO v_actor_role
  FROM public.users
  WHERE id = v_actor_id;

  IF v_actor_role = 'super_admin' THEN
    IF OLD.role = 'super_admin' AND NEW.role <> 'super_admin' THEN
      SELECT count(*) INTO v_remaining_super_admins
      FROM public.users
      WHERE role = 'super_admin' AND id <> OLD.id;

      IF v_remaining_super_admins = 0 THEN
        RAISE EXCEPTION 'Cannot demote the last super_admin';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF v_actor_role = 'admin' THEN
    IF OLD.role IN ('admin', 'super_admin') THEN
      RAISE EXCEPTION 'Admins cannot modify an admin or super_admin role';
    END IF;
    IF NEW.role NOT IN ('user', 'volunteer', 'manager') THEN
      RAISE EXCEPTION 'Admins can only assign user, volunteer, or manager roles';
    END IF;
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Permission denied: only admin or super_admin can change user roles';
END;
$$;

-- 3. Ensure current_user_role() helper exists (SECURITY DEFINER to avoid RLS recursion)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE id = auth.uid() LIMIT 1;
$$;

-- 4. Fix public.users SELECT & UPDATE RLS policies so super_admin & admin see and manage ALL users
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own or admin reads all" ON public.users;
DROP POLICY IF EXISTS "Users can read own profile" ON public.users;
DROP POLICY IF EXISTS "Admins can read all users" ON public.users;
CREATE POLICY "Users read own or admin reads all"
ON public.users
FOR SELECT
TO authenticated
USING (
  id = auth.uid()
  OR public.current_user_role() IN ('admin', 'super_admin', 'manager')
);

DROP POLICY IF EXISTS "Admins can update users" ON public.users;
CREATE POLICY "Admins can update users"
ON public.users
FOR UPDATE
TO authenticated
USING (
  id = auth.uid()
  OR public.current_user_role() IN ('admin', 'super_admin')
)
WITH CHECK (
  id = auth.uid()
  OR public.current_user_role() IN ('admin', 'super_admin')
);

-- 5. Backfill any auth.users not yet present in public.users
INSERT INTO public.users (id, email, name, role)
SELECT
  au.id,
  au.email,
  COALESCE(NULLIF(au.raw_user_meta_data->>'name', ''), split_part(au.email, '@', 1)),
  'user'
FROM auth.users au
WHERE NOT EXISTS (
  SELECT 1 FROM public.users pu WHERE pu.id = au.id
)
ON CONFLICT (id) DO NOTHING;

NOTIFY pgrst, 'reload schema';
