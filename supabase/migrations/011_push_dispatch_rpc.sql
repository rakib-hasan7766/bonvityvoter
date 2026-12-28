-- Migration 011: SECURITY DEFINER RPCs for Web Push dispatch without requiring service_role key

CREATE OR REPLACE FUNCTION public.get_push_targets(
  p_event_type text,
  p_target_user_id uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  endpoint text,
  p256dh text,
  auth text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := public.current_user_role();
BEGIN
  IF p_event_type IN ('notice', 'volunteer_task') THEN
    IF v_uid IS NULL OR v_role NOT IN ('admin', 'super_admin') THEN
      RAISE EXCEPTION 'Forbidden: admin or super_admin required';
    END IF;
  ELSIF p_event_type = 'test' THEN
    IF v_uid IS NULL THEN
      RAISE EXCEPTION 'Unauthorized';
    END IF;
  END IF;

  IF p_event_type = 'notice' THEN
    RETURN QUERY
    SELECT ps.id, ps.endpoint, ps.p256dh, ps.auth
    FROM public.push_subscriptions ps;
  ELSIF p_event_type = 'opinion' THEN
    RETURN QUERY
    SELECT ps.id, ps.endpoint, ps.p256dh, ps.auth
    FROM public.push_subscriptions ps
    WHERE ps.role IN ('admin', 'super_admin', 'manager');
  ELSIF p_event_type IN ('request', 'volunteer_application') THEN
    RETURN QUERY
    SELECT ps.id, ps.endpoint, ps.p256dh, ps.auth
    FROM public.push_subscriptions ps
    WHERE ps.role IN ('admin', 'super_admin');
  ELSIF p_event_type = 'volunteer_task' THEN
    RETURN QUERY
    SELECT ps.id, ps.endpoint, ps.p256dh, ps.auth
    FROM public.push_subscriptions ps
    WHERE ps.user_id = p_target_user_id;
  ELSIF p_event_type = 'test' THEN
    RETURN QUERY
    SELECT ps.id, ps.endpoint, ps.p256dh, ps.auth
    FROM public.push_subscriptions ps
    WHERE ps.user_id = v_uid;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.cleanup_push_subscriptions(p_ids uuid[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_ids IS NULL OR array_length(p_ids, 1) IS NULL THEN
    RETURN;
  END IF;
  DELETE FROM public.push_subscriptions WHERE id = ANY(p_ids);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_push_targets(text, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_push_subscriptions(uuid[]) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
