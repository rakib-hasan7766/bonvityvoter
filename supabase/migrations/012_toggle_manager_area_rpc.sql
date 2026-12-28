-- Migration 012: Allow admin and super_admin to manage manager_areas directly (RLS) AND via SECURITY DEFINER RPC.

ALTER TABLE public.manager_areas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage manager_areas" ON public.manager_areas;
CREATE POLICY "Admins manage manager_areas"
ON public.manager_areas
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid() AND u.role IN ('admin', 'super_admin')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid() AND u.role IN ('admin', 'super_admin')
  )
);

CREATE OR REPLACE FUNCTION public.toggle_manager_area(
  p_manager_id uuid,
  p_area_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_role text;
  v_exists boolean;
BEGIN
  SELECT role INTO v_caller_role
  FROM public.users
  WHERE id = auth.uid();

  IF v_caller_role NOT IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Permission denied';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.manager_areas
    WHERE manager_id = p_manager_id AND area_id = p_area_id
  ) INTO v_exists;

  IF v_exists THEN
    DELETE FROM public.manager_areas
    WHERE manager_id = p_manager_id AND area_id = p_area_id;
    RETURN jsonb_build_object('assigned', false);
  ELSE
    INSERT INTO public.manager_areas (manager_id, area_id)
    VALUES (p_manager_id, p_area_id);
    RETURN jsonb_build_object('assigned', true);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.toggle_manager_area(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.toggle_manager_area(uuid, uuid) TO authenticated;
