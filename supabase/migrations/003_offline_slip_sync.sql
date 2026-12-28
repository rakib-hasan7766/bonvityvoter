-- Migration 003: Slip event log + Last-Write-Wins batch sync RPC for offline support.

CREATE TABLE IF NOT EXISTS public.slip_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voter_id uuid NOT NULL REFERENCES public.voters(id) ON DELETE CASCADE,
  slip_given boolean NOT NULL,
  acted_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  acted_at timestamptz NOT NULL,
  client_event_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_slip_events_client_event_id
  ON public.slip_events(client_event_id)
  WHERE client_event_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_slip_events_voter_acted_at
  ON public.slip_events(voter_id, acted_at DESC);

ALTER TABLE public.slip_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff can view slip_events" ON public.slip_events;
CREATE POLICY "Staff can view slip_events"
ON public.slip_events
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid()
      AND u.role IN ('manager', 'admin', 'super_admin')
  )
);

CREATE OR REPLACE FUNCTION public.sync_slip_events(p_events jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := public.current_user_role();
  v_item jsonb;
  v_client_id text;
  v_voter_id uuid;
  v_slip_given boolean;
  v_acted_at timestamptz;
  v_synced_ids text[] := ARRAY[]::text[];
BEGIN
  IF v_uid IS NULL OR v_role NOT IN ('manager', 'admin', 'super_admin') THEN
    RAISE EXCEPTION 'Permission denied: manager, admin, or super_admin required';
  END IF;

  IF p_events IS NULL OR jsonb_typeof(p_events) <> 'array' THEN
    RETURN jsonb_build_object('synced_ids', '[]'::jsonb);
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_events)
  LOOP
    v_client_id := NULLIF(v_item->>'client_event_id', '');
    v_voter_id := (v_item->>'voter_id')::uuid;
    v_slip_given := (v_item->>'slip_given')::boolean;
    v_acted_at := COALESCE((v_item->>'acted_at')::timestamptz, now());

    -- Record every event in slip_events (idempotent by client_event_id).
    INSERT INTO public.slip_events (voter_id, slip_given, acted_by, acted_at, client_event_id)
    VALUES (v_voter_id, v_slip_given, v_uid, v_acted_at, v_client_id)
    ON CONFLICT (client_event_id) WHERE client_event_id IS NOT NULL DO NOTHING;

    -- Last-Write-Wins: update voters only if this event is >= the stored timestamp.
    UPDATE public.voters
    SET
      slip_given = v_slip_given,
      slip_given_at = CASE WHEN v_slip_given THEN v_acted_at ELSE NULL END,
      slip_given_by = CASE WHEN v_slip_given THEN v_uid ELSE NULL END
    WHERE id = v_voter_id
      AND (slip_given_at IS NULL OR v_acted_at >= slip_given_at);

    IF v_client_id IS NOT NULL THEN
      v_synced_ids := array_append(v_synced_ids, v_client_id);
    END IF;
  END LOOP;

  RETURN jsonb_build_object('synced_ids', to_jsonb(v_synced_ids));
END;
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

GRANT EXECUTE ON FUNCTION public.sync_slip_events(jsonb) TO authenticated;
NOTIFY pgrst, 'reload schema';
