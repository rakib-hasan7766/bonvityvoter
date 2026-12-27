-- Migration 001: Guard users.role changes at the database level.
-- Rules:
--   1. Only admin or super_admin can change users.role (SQL Editor / service_role bypassed when auth.uid() IS NULL).
--   2. admin can only change user <-> manager; cannot promote to admin/super_admin or demote admin/super_admin.
--   3. super_admin can change any role, except demoting the last remaining super_admin.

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

  IF NEW.role NOT IN ('user', 'manager', 'admin', 'super_admin') THEN
    RAISE EXCEPTION 'Invalid role: %', NEW.role;
  END IF;

  v_actor_id := auth.uid();
  -- Allow administrative changes from SQL Editor / service_role without an auth user session.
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
    IF NEW.role NOT IN ('user', 'manager') THEN
      RAISE EXCEPTION 'Admins can only assign user or manager roles';
    END IF;
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Permission denied: only admin or super_admin can change user roles';
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_user_role_change ON public.users;

CREATE TRIGGER trg_guard_user_role_change
BEFORE UPDATE OF role ON public.users
FOR EACH ROW
EXECUTE FUNCTION public.guard_user_role_change();
