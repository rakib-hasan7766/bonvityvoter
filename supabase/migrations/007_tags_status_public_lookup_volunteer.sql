-- Migration 007: Voter campaign tags, follow-up notes, voter_status, public center lookup RPC, and volunteer applications.

-- 1. Extend public.voters with tags, follow-up notes, and voter status
ALTER TABLE public.voters
  ADD COLUMN IF NOT EXISTS campaign_tag text,
  ADD COLUMN IF NOT EXISTS follow_up_note text,
  ADD COLUMN IF NOT EXISTS voter_status text NOT NULL DEFAULT 'active';

CREATE INDEX IF NOT EXISTS idx_voters_voter_status
  ON public.voters(voter_status)
  WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_voters_campaign_tag
  ON public.voters(campaign_tag)
  WHERE campaign_tag IS NOT NULL;

-- 2. Staff RPC: Update voter tag, follow-up note, or voter status
CREATE OR REPLACE FUNCTION public.update_voter_field_meta(
  p_voter_id uuid,
  p_campaign_tag text DEFAULT NULL,
  p_clear_tag boolean DEFAULT false,
  p_follow_up_note text DEFAULT NULL,
  p_voter_status text DEFAULT NULL
)
RETURNS public.voters
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := public.current_user_role();
  v_row public.voters%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR v_role NOT IN ('manager', 'admin', 'super_admin') THEN
    RAISE EXCEPTION 'Permission denied: staff role required';
  END IF;

  IF p_campaign_tag IS NOT NULL AND p_campaign_tag NOT IN ('supporter', 'undecided', 'expatriate', 'needs_transport') THEN
    RAISE EXCEPTION 'Invalid campaign_tag: %', p_campaign_tag;
  END IF;

  IF p_voter_status IS NOT NULL AND p_voter_status NOT IN ('active', 'duplicate', 'deceased', 'expatriate') THEN
    RAISE EXCEPTION 'Invalid voter_status: %', p_voter_status;
  END IF;

  UPDATE public.voters
  SET
    campaign_tag = CASE
      WHEN p_clear_tag THEN NULL
      WHEN p_campaign_tag IS NOT NULL THEN p_campaign_tag
      ELSE campaign_tag
    END,
    follow_up_note = CASE
      WHEN p_follow_up_note IS NOT NULL THEN NULLIF(trim(p_follow_up_note), '')
      ELSE follow_up_note
    END,
    voter_status = COALESCE(p_voter_status, voter_status)
  WHERE id = p_voter_id
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Voter not found';
  END IF;

  RETURN v_row;
END;
$$;

-- 3. Public RPC (anon + authenticated): Lookup voting center & serial by name + parent + birth year (max 3 rows)
CREATE OR REPLACE FUNCTION public.public_find_voter_center(
  p_name text,
  p_parent_name text,
  p_birth_year text
)
RETURNS TABLE (
  name text,
  voting_center text,
  serial_no text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text := trim(COALESCE(p_name, ''));
  v_parent text := trim(COALESCE(p_parent_name, ''));
  v_year text := regexp_replace(public.bn_to_en_digits(trim(COALESCE(p_birth_year, ''))), '[^0-9]', '', 'g');
BEGIN
  IF v_name = '' OR v_parent = '' OR length(v_year) <> 4 THEN
    RAISE EXCEPTION 'Name, parent name, and 4-digit birth year are required';
  END IF;

  RETURN QUERY
  SELECT
    v.name::text,
    COALESCE(a.name, '-')::text AS voting_center,
    v.serial_no::text
  FROM public.voters v
  LEFT JOIN public.areas a ON a.id = v.area_id AND a.deleted_at IS NULL
  WHERE v.is_deleted = false
    AND v.deleted_at IS NULL
    AND COALESCE(v.voter_status, 'active') = 'active'
    AND v.name ILIKE '%' || v_name || '%'
    AND (
      COALESCE(v.father_husband_name, '') ILIKE '%' || v_parent || '%'
      OR COALESCE(v.mother_name, '') ILIKE '%' || v_parent || '%'
    )
    AND public.bn_to_en_digits(v.birth_date) LIKE '%' || v_year || '%'
  ORDER BY v.serial_no, v.id
  LIMIT 3;
END;
$$;

-- 4. Volunteer applications table
CREATE TABLE IF NOT EXISTS public.volunteer_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  area_id uuid REFERENCES public.areas(id) ON DELETE SET NULL,
  ward_name text,
  message text,
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.volunteer_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage volunteer_applications" ON public.volunteer_applications;
CREATE POLICY "Admins can manage volunteer_applications"
ON public.volunteer_applications
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid()
      AND u.role IN ('admin', 'super_admin')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid()
      AND u.role IN ('admin', 'super_admin')
  )
);

CREATE OR REPLACE FUNCTION public.submit_volunteer_application(
  p_name text,
  p_phone text,
  p_area_id uuid DEFAULT NULL,
  p_ward_name text DEFAULT NULL,
  p_message text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF trim(COALESCE(p_name, '')) = '' OR trim(COALESCE(p_phone, '')) = '' THEN
    RAISE EXCEPTION 'Name and phone are required';
  END IF;

  INSERT INTO public.volunteer_applications (name, phone, area_id, ward_name, message, user_id)
  VALUES (
    trim(p_name),
    trim(p_phone),
    p_area_id,
    NULLIF(trim(COALESCE(p_ward_name, '')), ''),
    NULLIF(trim(COALESCE(p_message, '')), ''),
    auth.uid()
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.review_volunteer_application(
  p_application_id uuid,
  p_approve boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := public.current_user_role();
  v_app public.volunteer_applications%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR v_role NOT IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Permission denied: admin or super_admin required';
  END IF;

  SELECT * INTO v_app
  FROM public.volunteer_applications
  WHERE id = p_application_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found';
  END IF;

  UPDATE public.volunteer_applications
  SET
    status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,
    reviewed_by = v_uid,
    reviewed_at = now()
  WHERE id = p_application_id;

  IF p_approve AND v_app.user_id IS NOT NULL THEN
    UPDATE public.users
    SET role = 'manager'
    WHERE id = v_app.user_id AND role = 'user';

    IF v_app.area_id IS NOT NULL THEN
      INSERT INTO public.manager_areas (manager_id, area_id)
      SELECT v_app.user_id, v_app.area_id
      WHERE NOT EXISTS (
        SELECT 1 FROM public.manager_areas
        WHERE manager_id = v_app.user_id AND area_id = v_app.area_id
      );
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'id', p_application_id,
    'status', CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_voter_field_meta(uuid, text, boolean, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.public_find_voter_center(text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_volunteer_application(text, text, uuid, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.review_volunteer_application(uuid, boolean) TO authenticated;

NOTIFY pgrst, 'reload schema';
