-- Migration 004: Opinion tracking codes, workflow statuses, assignment, admin reply, and secure RPCs.

-- 1. Extend public.opinions
ALTER TABLE public.opinions
  ADD COLUMN IF NOT EXISTS tracking_code text,
  ADD COLUMN IF NOT EXISTS assigned_to uuid REFERENCES public.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS admin_reply text,
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now(),
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS idx_opinions_tracking_code
  ON public.opinions(tracking_code)
  WHERE tracking_code IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_opinions_assigned_to
  ON public.opinions(assigned_to)
  WHERE assigned_to IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_opinions_user_id
  ON public.opinions(user_id)
  WHERE user_id IS NOT NULL;

-- 2. Helper to generate unique BV-XXXXX tracking codes
CREATE OR REPLACE FUNCTION public.generate_opinion_tracking_code()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  v_i int;
BEGIN
  LOOP
    v_code := 'BV-';
    FOR v_i IN 1..5 LOOP
      v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (
      SELECT 1 FROM public.opinions WHERE tracking_code = v_code
    );
  END LOOP;
  RETURN v_code;
END;
$$;

-- 3. Migrate existing status values (unread/read -> নতুন/চলছে) and backfill tracking codes
UPDATE public.opinions
SET status = CASE
  WHEN status = 'read' THEN 'চলছে'
  WHEN status IN ('নতুন', 'চলছে', 'সমাধান') THEN status
  ELSE 'নতুন'
END,
tracking_code = COALESCE(NULLIF(tracking_code, ''), public.generate_opinion_tracking_code()),
updated_at = COALESCE(updated_at, created_at, now());

ALTER TABLE public.opinions
  ALTER COLUMN status SET DEFAULT 'নতুন';

-- 4. Triggers for defaults and updated_at
CREATE OR REPLACE FUNCTION public.opinions_before_insert()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.tracking_code IS NULL OR NEW.tracking_code = '' THEN
    NEW.tracking_code := public.generate_opinion_tracking_code();
  END IF;

  IF NEW.status IS NULL OR NEW.status IN ('', 'unread') THEN
    NEW.status := 'নতুন';
  ELSIF NEW.status = 'read' THEN
    NEW.status := 'চলছে';
  END IF;

  IF NEW.user_id IS NULL AND auth.uid() IS NOT NULL THEN
    NEW.user_id := auth.uid();
  END IF;

  NEW.updated_at := COALESCE(NEW.updated_at, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_opinions_before_insert ON public.opinions;
CREATE TRIGGER trg_opinions_before_insert
BEFORE INSERT ON public.opinions
FOR EACH ROW
EXECUTE FUNCTION public.opinions_before_insert();

CREATE OR REPLACE FUNCTION public.opinions_before_update()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_opinions_before_update ON public.opinions;
CREATE TRIGGER trg_opinions_before_update
BEFORE UPDATE ON public.opinions
FOR EACH ROW
EXECUTE FUNCTION public.opinions_before_update();

-- 5. Public RPC: Submit opinion and return tracking_code
CREATE OR REPLACE FUNCTION public.submit_opinion(
  p_name text,
  p_phone text DEFAULT NULL,
  p_message text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.opinions%ROWTYPE;
BEGIN
  IF trim(COALESCE(p_name, '')) = '' OR trim(COALESCE(p_message, '')) = '' THEN
    RAISE EXCEPTION 'Name and message are required';
  END IF;

  INSERT INTO public.opinions (name, phone, message, status, user_id)
  VALUES (
    trim(p_name),
    NULLIF(trim(COALESCE(p_phone, '')), ''),
    trim(p_message),
    'নতুন',
    auth.uid()
  )
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'tracking_code', v_row.tracking_code,
    'status', v_row.status
  );
END;
$$;

-- 6. Public RPC: Lookup single opinion status by tracking_code (+ phone if set)
CREATE OR REPLACE FUNCTION public.lookup_opinion_status(
  p_tracking_code text,
  p_phone text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code text := upper(trim(COALESCE(p_tracking_code, '')));
  v_phone text := regexp_replace(trim(COALESCE(p_phone, '')), '[^0-9]', '', 'g');
  v_row public.opinions%ROWTYPE;
  v_stored_phone text;
BEGIN
  IF v_code = '' THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  SELECT * INTO v_row
  FROM public.opinions
  WHERE upper(tracking_code) = v_code
    AND deleted_at IS NULL
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  v_stored_phone := regexp_replace(COALESCE(v_row.phone, ''), '[^0-9]', '', 'g');
  IF v_stored_phone <> '' AND v_phone <> v_stored_phone THEN
    RETURN jsonb_build_object(
      'found', false,
      'phone_required', true
    );
  END IF;

  RETURN jsonb_build_object(
    'found', true,
    'tracking_code', v_row.tracking_code,
    'status', v_row.status,
    'admin_reply', v_row.admin_reply,
    'created_at', v_row.created_at,
    'updated_at', v_row.updated_at
  );
END;
$$;

-- 7. Staff RPC: Update opinion status, assignment, or reply
CREATE OR REPLACE FUNCTION public.update_opinion_tracking(
  p_opinion_id uuid,
  p_status text DEFAULT NULL,
  p_assigned_to uuid DEFAULT NULL,
  p_clear_assigned boolean DEFAULT false,
  p_admin_reply text DEFAULT NULL
)
RETURNS public.opinions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := public.current_user_role();
  v_row public.opinions%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR v_role NOT IN ('manager', 'admin', 'super_admin') THEN
    RAISE EXCEPTION 'Permission denied';
  END IF;

  SELECT * INTO v_row
  FROM public.opinions
  WHERE id = p_opinion_id AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Opinion not found';
  END IF;

  IF p_status IS NOT NULL AND p_status NOT IN ('নতুন', 'চলছে', 'সমাধান') THEN
    RAISE EXCEPTION 'Invalid status: %', p_status;
  END IF;

  IF v_role = 'manager' THEN
    IF v_row.assigned_to IS DISTINCT FROM v_uid THEN
      RAISE EXCEPTION 'Managers can only update opinions assigned to them';
    END IF;
    UPDATE public.opinions
    SET status = COALESCE(p_status, status)
    WHERE id = p_opinion_id
    RETURNING * INTO v_row;
    RETURN v_row;
  END IF;

  UPDATE public.opinions
  SET
    status = COALESCE(p_status, status),
    assigned_to = CASE
      WHEN p_clear_assigned THEN NULL
      WHEN p_assigned_to IS NOT NULL THEN p_assigned_to
      ELSE assigned_to
    END,
    admin_reply = CASE
      WHEN p_admin_reply IS NOT NULL THEN NULLIF(trim(p_admin_reply), '')
      ELSE admin_reply
    END
  WHERE id = p_opinion_id
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

-- 8. User RPC: List logged-in user's own opinions with replies
CREATE OR REPLACE FUNCTION public.get_my_opinions()
RETURNS SETOF public.opinions
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT *
  FROM public.opinions
  WHERE user_id = auth.uid()
    AND deleted_at IS NULL
  ORDER BY created_at DESC;
$$;

-- 9. Ensure helper + explicit RPC grants and reload PostgREST schema cache
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

GRANT EXECUTE ON FUNCTION public.submit_opinion(text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lookup_opinion_status(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_opinion_tracking(uuid, text, uuid, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_opinions() TO authenticated;

NOTIFY pgrst, 'reload schema';
