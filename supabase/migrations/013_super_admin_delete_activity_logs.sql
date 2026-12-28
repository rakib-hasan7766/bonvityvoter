-- Allow only super_admin to delete activity_log (both RLS policy and SECURITY DEFINER RPC)

ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Super admin delete activity_log" ON public.activity_log;
CREATE POLICY "Super admin delete activity_log"
  ON public.activity_log
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid() AND u.role = 'super_admin'
    )
  );

CREATE OR REPLACE FUNCTION public.delete_activity_log(
  p_log_id uuid DEFAULT NULL,
  p_delete_all boolean DEFAULT false
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
  v_deleted integer := 0;
BEGIN
  SELECT role INTO v_role FROM public.users WHERE id = auth.uid();
  IF v_role IS DISTINCT FROM 'super_admin' THEN
    RAISE EXCEPTION 'Forbidden: super_admin only';
  END IF;

  IF p_delete_all THEN
    DELETE FROM public.activity_log;
    GET DIAGNOSTICS v_deleted = ROW_COUNT;
    RETURN v_deleted;
  ELSIF p_log_id IS NOT NULL THEN
    DELETE FROM public.activity_log WHERE id = p_log_id;
    GET DIAGNOSTICS v_deleted = ROW_COUNT;
    RETURN v_deleted;
  END IF;

  RETURN 0;
END;
$$;

GRANT EXECUTE ON FUNCTION public.delete_activity_log(uuid, boolean) TO authenticated;
