-- Migration 006: User features — "My Info" server-side RPC + Voter correction requests.

-- 1. Extend delete_requests for voter info correction requests
ALTER TABLE public.delete_requests
  ADD COLUMN IF NOT EXISTS correction_field text,
  ADD COLUMN IF NOT EXISTS correction_value text;

-- 2. Helper: normalize Bangla digits to English digits
CREATE OR REPLACE FUNCTION public.bn_to_en_digits(p_text text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT translate(COALESCE(p_text, ''), '০১২৩৪৫৬৭৮৯', '0123456789');
$$;

-- 3. Server-side RPC: "আমার তথ্য" (max 3 results, returns only id, name, voting_center, serial_no)
CREATE OR REPLACE FUNCTION public.find_my_voter_info(
  p_name text,
  p_parent_name text,
  p_birth_year text
)
RETURNS TABLE (
  id uuid,
  name text,
  voting_center text,
  serial_no text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_name text := trim(COALESCE(p_name, ''));
  v_parent text := trim(COALESCE(p_parent_name, ''));
  v_year text := regexp_replace(public.bn_to_en_digits(trim(COALESCE(p_birth_year, ''))), '[^0-9]', '', 'g');
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF v_name = '' OR v_parent = '' OR length(v_year) <> 4 THEN
    RAISE EXCEPTION 'Name, parent name, and 4-digit birth year are required';
  END IF;

  RETURN QUERY
  SELECT
    v.id,
    v.name::text,
    COALESCE(a.name, '-')::text AS voting_center,
    v.serial_no::text
  FROM public.voters v
  LEFT JOIN public.areas a ON a.id = v.area_id AND a.deleted_at IS NULL
  WHERE v.is_deleted = false
    AND v.deleted_at IS NULL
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

-- 4. RPC: Submit voter info correction request
CREATE OR REPLACE FUNCTION public.submit_voter_correction(
  p_voter_id uuid,
  p_field text,
  p_correct_value text,
  p_reason text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_val text := trim(COALESCE(p_correct_value, ''));
  v_req_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_field NOT IN (
    'name',
    'father_husband_name',
    'mother_name',
    'occupation',
    'birth_date',
    'address_full',
    'ward_name'
  ) THEN
    RAISE EXCEPTION 'Invalid correction field: %', p_field;
  END IF;

  IF v_val = '' THEN
    RAISE EXCEPTION 'Corrected value is required';
  END IF;

  INSERT INTO public.delete_requests (
    voter_id,
    requested_by,
    request_type,
    correction_field,
    correction_value,
    reason,
    status
  )
  VALUES (
    p_voter_id,
    v_uid,
    'correction',
    p_field,
    v_val,
    COALESCE(NULLIF(trim(COALESCE(p_reason, '')), ''), 'তথ্য সংশোধন অনুরোধ'),
    'pending'
  )
  RETURNING id INTO v_req_id;

  RETURN v_req_id;
END;
$$;

-- 5. Admin RPC: Approve or reject a voter correction request (updates voters + triggers activity_log)
CREATE OR REPLACE FUNCTION public.approve_voter_correction(
  p_request_id uuid,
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
  v_req public.delete_requests%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR v_role NOT IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Permission denied: admin or super_admin required';
  END IF;

  SELECT * INTO v_req
  FROM public.delete_requests
  WHERE id = p_request_id
    AND request_type = 'correction'
    AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Correction request not found';
  END IF;

  IF v_req.status <> 'pending' THEN
    RAISE EXCEPTION 'Request already processed';
  END IF;

  IF p_approve THEN
    UPDATE public.voters
    SET
      name = CASE WHEN v_req.correction_field = 'name' THEN v_req.correction_value ELSE name END,
      father_husband_name = CASE WHEN v_req.correction_field = 'father_husband_name' THEN v_req.correction_value ELSE father_husband_name END,
      mother_name = CASE WHEN v_req.correction_field = 'mother_name' THEN v_req.correction_value ELSE mother_name END,
      occupation = CASE WHEN v_req.correction_field = 'occupation' THEN v_req.correction_value ELSE occupation END,
      birth_date = CASE WHEN v_req.correction_field = 'birth_date' THEN v_req.correction_value ELSE birth_date END,
      address_full = CASE WHEN v_req.correction_field = 'address_full' THEN v_req.correction_value ELSE address_full END,
      ward_name = CASE WHEN v_req.correction_field = 'ward_name' THEN v_req.correction_value ELSE ward_name END
    WHERE id = v_req.voter_id;
  END IF;

  UPDATE public.delete_requests
  SET
    status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,
    reviewed_by = v_uid,
    reviewed_at = now()
  WHERE id = p_request_id;

  RETURN jsonb_build_object(
    'request_id', p_request_id,
    'status', CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.find_my_voter_info(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_voter_correction(uuid, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_voter_correction(uuid, boolean) TO authenticated;

NOTIFY pgrst, 'reload schema';
