-- Migration 012: User account suspend / block support for Admin & Super Admin

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS is_suspended boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS suspended_reason text,
  ADD COLUMN IF NOT EXISTS suspended_at timestamptz,
  ADD COLUMN IF NOT EXISTS suspended_by uuid REFERENCES public.users(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.toggle_user_suspend(
  p_user_id uuid,
  p_suspend boolean,
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id uuid := auth.uid();
  v_actor_role text := public.current_user_role();
  v_target public.users%ROWTYPE;
BEGIN
  IF v_actor_id IS NULL OR v_actor_role NOT IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Permission denied: admin or super_admin required';
  END IF;

  IF p_user_id = v_actor_id THEN
    RAISE EXCEPTION 'Cannot suspend your own account';
  END IF;

  SELECT * INTO v_target FROM public.users WHERE id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  IF v_actor_role = 'admin' AND v_target.role IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Admins cannot suspend an admin or super_admin';
  END IF;

  IF v_target.role = 'super_admin' AND p_suspend THEN
    IF (SELECT count(*) FROM public.users WHERE role = 'super_admin' AND id <> p_user_id AND NOT is_suspended) = 0 THEN
      RAISE EXCEPTION 'Cannot suspend the last active super_admin';
    END IF;
  END IF;

  UPDATE public.users
  SET
    is_suspended = p_suspend,
    suspended_reason = CASE WHEN p_suspend THEN NULLIF(trim(COALESCE(p_reason, '')), '') ELSE NULL END,
    suspended_at = CASE WHEN p_suspend THEN now() ELSE NULL END,
    suspended_by = CASE WHEN p_suspend THEN v_actor_id ELSE NULL END
  WHERE id = p_user_id;

  RETURN jsonb_build_object(
    'id', p_user_id,
    'is_suspended', p_suspend
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.toggle_user_suspend(uuid, boolean, text) TO authenticated;

NOTIFY pgrst, 'reload schema';
