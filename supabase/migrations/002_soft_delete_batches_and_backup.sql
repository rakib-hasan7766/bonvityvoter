-- Migration 002: Soft-delete batches, atomic delete/restore/purge RPCs, and server-verified backup export.

-- 1. Delete batches audit/recycle-bin table
CREATE TABLE IF NOT EXISTS public.delete_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_type text NOT NULL CHECK (batch_type IN ('all_data', 'area', 'upload', 'voter')),
  label text NOT NULL,
  deleted_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  deleted_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  voter_count integer NOT NULL DEFAULT 0,
  area_count integer NOT NULL DEFAULT 0,
  upload_count integer NOT NULL DEFAULT 0,
  opinion_count integer NOT NULL DEFAULT 0,
  request_count integer NOT NULL DEFAULT 0,
  restored_at timestamptz,
  restored_by uuid REFERENCES public.users(id) ON DELETE SET NULL
);

ALTER TABLE public.delete_batches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view delete_batches" ON public.delete_batches;
CREATE POLICY "Admins can view delete_batches"
ON public.delete_batches
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid()
      AND u.role IN ('admin', 'super_admin')
  )
);

-- 2. Soft-delete columns on existing tables
ALTER TABLE public.areas
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS delete_batch_id uuid REFERENCES public.delete_batches(id) ON DELETE SET NULL;

ALTER TABLE public.uploads
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS delete_batch_id uuid REFERENCES public.delete_batches(id) ON DELETE SET NULL;

ALTER TABLE public.voters
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS delete_batch_id uuid REFERENCES public.delete_batches(id) ON DELETE SET NULL;

ALTER TABLE public.opinions
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS delete_batch_id uuid REFERENCES public.delete_batches(id) ON DELETE SET NULL;

ALTER TABLE public.delete_requests
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS delete_batch_id uuid REFERENCES public.delete_batches(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_voters_delete_batch ON public.voters(delete_batch_id) WHERE delete_batch_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_areas_deleted_at ON public.areas(deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_uploads_deleted_at ON public.uploads(deleted_at) WHERE deleted_at IS NULL;

-- 3. Helper: get current authenticated user's role
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

-- 4. Atomic RPC: Soft-delete all data (super_admin only)
CREATE OR REPLACE FUNCTION public.soft_delete_all_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := public.current_user_role();
  v_batch_id uuid;
  v_now timestamptz := now();
  v_voters int := 0;
  v_uploads int := 0;
  v_opinions int := 0;
  v_requests int := 0;
BEGIN
  IF v_uid IS NULL OR v_role <> 'super_admin' THEN
    RAISE EXCEPTION 'Permission denied: only super_admin can perform All Data Delete';
  END IF;

  INSERT INTO public.delete_batches (batch_type, label, deleted_by, deleted_at)
  VALUES ('all_data', 'All Data Delete', v_uid, v_now)
  RETURNING id INTO v_batch_id;

  UPDATE public.delete_requests
  SET deleted_at = v_now, delete_batch_id = v_batch_id
  WHERE deleted_at IS NULL;
  GET DIAGNOSTICS v_requests = ROW_COUNT;

  UPDATE public.opinions
  SET deleted_at = v_now, delete_batch_id = v_batch_id
  WHERE deleted_at IS NULL;
  GET DIAGNOSTICS v_opinions = ROW_COUNT;

  UPDATE public.voters
  SET is_deleted = true, deleted_at = v_now, delete_batch_id = v_batch_id
  WHERE is_deleted = false AND deleted_at IS NULL;
  GET DIAGNOSTICS v_voters = ROW_COUNT;

  UPDATE public.uploads
  SET deleted_at = v_now, delete_batch_id = v_batch_id
  WHERE deleted_at IS NULL;
  GET DIAGNOSTICS v_uploads = ROW_COUNT;

  UPDATE public.delete_batches
  SET voter_count = v_voters,
      upload_count = v_uploads,
      opinion_count = v_opinions,
      request_count = v_requests
  WHERE id = v_batch_id;

  RETURN jsonb_build_object(
    'batch_id', v_batch_id,
    'voters', v_voters,
    'uploads', v_uploads,
    'opinions', v_opinions,
    'requests', v_requests
  );
END;
$$;

-- 5. Atomic RPC: Soft-delete an area + its uploads + its voters (admin or super_admin)
CREATE OR REPLACE FUNCTION public.soft_delete_area(p_area_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := public.current_user_role();
  v_area_name text;
  v_batch_id uuid;
  v_now timestamptz := now();
  v_voters int := 0;
  v_uploads int := 0;
BEGIN
  IF v_uid IS NULL OR v_role NOT IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Permission denied: admin or super_admin required';
  END IF;

  SELECT name INTO v_area_name
  FROM public.areas
  WHERE id = p_area_id AND deleted_at IS NULL;

  IF v_area_name IS NULL THEN
    RAISE EXCEPTION 'Area not found or already deleted';
  END IF;

  INSERT INTO public.delete_batches (batch_type, label, deleted_by, deleted_at, area_count)
  VALUES ('area', 'এলাকা: ' || v_area_name, v_uid, v_now, 1)
  RETURNING id INTO v_batch_id;

  UPDATE public.voters
  SET is_deleted = true, deleted_at = v_now, delete_batch_id = v_batch_id
  WHERE area_id = p_area_id AND is_deleted = false AND deleted_at IS NULL;
  GET DIAGNOSTICS v_voters = ROW_COUNT;

  UPDATE public.uploads
  SET deleted_at = v_now, delete_batch_id = v_batch_id
  WHERE area_id = p_area_id AND deleted_at IS NULL;
  GET DIAGNOSTICS v_uploads = ROW_COUNT;

  UPDATE public.areas
  SET deleted_at = v_now, delete_batch_id = v_batch_id
  WHERE id = p_area_id AND deleted_at IS NULL;

  UPDATE public.delete_batches
  SET voter_count = v_voters, upload_count = v_uploads
  WHERE id = v_batch_id;

  RETURN jsonb_build_object(
    'batch_id', v_batch_id,
    'voters', v_voters,
    'uploads', v_uploads
  );
END;
$$;

-- 6. Atomic RPC: Soft-delete an upload + its voters (admin or super_admin)
CREATE OR REPLACE FUNCTION public.soft_delete_upload(p_upload_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := public.current_user_role();
  v_filename text;
  v_batch_id uuid;
  v_now timestamptz := now();
  v_voters int := 0;
BEGIN
  IF v_uid IS NULL OR v_role NOT IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Permission denied: admin or super_admin required';
  END IF;

  SELECT filename INTO v_filename
  FROM public.uploads
  WHERE id = p_upload_id AND deleted_at IS NULL;

  IF v_filename IS NULL THEN
    RAISE EXCEPTION 'Upload not found or already deleted';
  END IF;

  INSERT INTO public.delete_batches (batch_type, label, deleted_by, deleted_at, upload_count)
  VALUES ('upload', 'আপলোড: ' || v_filename, v_uid, v_now, 1)
  RETURNING id INTO v_batch_id;

  UPDATE public.voters
  SET is_deleted = true, deleted_at = v_now, delete_batch_id = v_batch_id
  WHERE upload_id = p_upload_id AND is_deleted = false AND deleted_at IS NULL;
  GET DIAGNOSTICS v_voters = ROW_COUNT;

  UPDATE public.uploads
  SET deleted_at = v_now, delete_batch_id = v_batch_id
  WHERE id = p_upload_id AND deleted_at IS NULL;

  UPDATE public.delete_batches
  SET voter_count = v_voters
  WHERE id = v_batch_id;

  RETURN jsonb_build_object(
    'batch_id', v_batch_id,
    'voters', v_voters
  );
END;
$$;

-- 7. Atomic RPC: Restore a delete batch
CREATE OR REPLACE FUNCTION public.restore_delete_batch(p_batch_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := public.current_user_role();
  v_batch public.delete_batches%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR v_role NOT IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Permission denied: admin or super_admin required';
  END IF;

  SELECT * INTO v_batch FROM public.delete_batches WHERE id = p_batch_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Delete batch not found';
  END IF;
  IF v_batch.restored_at IS NOT NULL THEN
    RAISE EXCEPTION 'Delete batch already restored';
  END IF;
  IF v_batch.batch_type = 'all_data' AND v_role <> 'super_admin' THEN
    RAISE EXCEPTION 'Permission denied: only super_admin can restore All Data Delete';
  END IF;

  UPDATE public.areas
  SET deleted_at = NULL, delete_batch_id = NULL
  WHERE delete_batch_id = p_batch_id;

  UPDATE public.uploads
  SET deleted_at = NULL, delete_batch_id = NULL
  WHERE delete_batch_id = p_batch_id;

  UPDATE public.voters
  SET is_deleted = false, deleted_at = NULL, delete_batch_id = NULL
  WHERE delete_batch_id = p_batch_id;

  UPDATE public.opinions
  SET deleted_at = NULL, delete_batch_id = NULL
  WHERE delete_batch_id = p_batch_id;

  UPDATE public.delete_requests
  SET deleted_at = NULL, delete_batch_id = NULL
  WHERE delete_batch_id = p_batch_id;

  UPDATE public.delete_batches
  SET restored_at = now(), restored_by = v_uid
  WHERE id = p_batch_id;

  RETURN jsonb_build_object('restored', true, 'batch_id', p_batch_id);
END;
$$;

-- 8. Atomic RPC: Permanently purge a single delete batch
CREATE OR REPLACE FUNCTION public.purge_delete_batch(p_batch_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := public.current_user_role();
  v_batch public.delete_batches%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR v_role NOT IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Permission denied: admin or super_admin required';
  END IF;

  SELECT * INTO v_batch FROM public.delete_batches WHERE id = p_batch_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Delete batch not found';
  END IF;
  IF v_batch.batch_type = 'all_data' AND v_role <> 'super_admin' THEN
    RAISE EXCEPTION 'Permission denied: only super_admin can purge All Data Delete';
  END IF;

  DELETE FROM public.delete_requests WHERE delete_batch_id = p_batch_id;
  DELETE FROM public.opinions WHERE delete_batch_id = p_batch_id;
  DELETE FROM public.voters WHERE delete_batch_id = p_batch_id;
  DELETE FROM public.uploads WHERE delete_batch_id = p_batch_id;
  DELETE FROM public.areas WHERE delete_batch_id = p_batch_id;
  DELETE FROM public.delete_batches WHERE id = p_batch_id;

  RETURN jsonb_build_object('purged', true, 'batch_id', p_batch_id);
END;
$$;

-- 9. Atomic RPC: Purge all expired (non-restored) batches
CREATE OR REPLACE FUNCTION public.purge_expired_delete_batches()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := public.current_user_role();
  v_count int := 0;
  v_batch_ids uuid[];
BEGIN
  IF v_uid IS NULL OR v_role NOT IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Permission denied: admin or super_admin required';
  END IF;

  SELECT array_agg(id) INTO v_batch_ids
  FROM public.delete_batches
  WHERE restored_at IS NULL
    AND expires_at <= now()
    AND (batch_type <> 'all_data' OR v_role = 'super_admin');

  IF v_batch_ids IS NULL OR array_length(v_batch_ids, 1) IS NULL THEN
    RETURN jsonb_build_object('purged_batches', 0);
  END IF;

  DELETE FROM public.delete_requests WHERE delete_batch_id = ANY(v_batch_ids);
  DELETE FROM public.opinions WHERE delete_batch_id = ANY(v_batch_ids);
  DELETE FROM public.voters WHERE delete_batch_id = ANY(v_batch_ids);
  DELETE FROM public.uploads WHERE delete_batch_id = ANY(v_batch_ids);
  DELETE FROM public.areas WHERE delete_batch_id = ANY(v_batch_ids);
  DELETE FROM public.delete_batches WHERE id = ANY(v_batch_ids);
  GET DIAGNOSTICS v_count = ROW_COUNT;

  RETURN jsonb_build_object('purged_batches', v_count);
END;
$$;

-- 10. Server-verified Excel backup export RPC (admin or super_admin only)
CREATE OR REPLACE FUNCTION public.export_voters_backup(p_area_id uuid DEFAULT NULL)
RETURNS TABLE (
  id uuid,
  serial_no text,
  voter_no text,
  name text,
  gender text,
  father_husband_name text,
  mother_name text,
  occupation text,
  birth_date text,
  age integer,
  address_full text,
  area_id uuid,
  ward_name text,
  slip_given boolean,
  slip_given_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := public.current_user_role();
BEGIN
  IF v_uid IS NULL OR v_role NOT IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Permission denied: only admin or super_admin can export voter backup';
  END IF;

  RETURN QUERY
  SELECT
    v.id,
    v.serial_no::text,
    v.voter_no::text,
    v.name::text,
    v.gender::text,
    v.father_husband_name::text,
    v.mother_name::text,
    v.occupation::text,
    v.birth_date::text,
    v.age::integer,
    v.address_full::text,
    v.area_id,
    v.ward_name::text,
    v.slip_given,
    v.slip_given_at
  FROM public.voters v
  WHERE v.is_deleted = false
    AND v.deleted_at IS NULL
    AND (p_area_id IS NULL OR v.area_id = p_area_id)
  ORDER BY v.area_id, v.gender, v.serial_no, v.id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.soft_delete_all_data() TO authenticated;
GRANT EXECUTE ON FUNCTION public.soft_delete_area(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.soft_delete_upload(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.restore_delete_batch(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purge_delete_batch(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.purge_expired_delete_batches() TO authenticated;
GRANT EXECUTE ON FUNCTION public.export_voters_backup(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
