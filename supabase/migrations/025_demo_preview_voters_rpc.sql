-- Public read-only masked preview RPCs for Demo Mode ("live website view" without serial_no or birth_date)
DROP FUNCTION IF EXISTS public.get_demo_preview_areas();
CREATE OR REPLACE FUNCTION public.get_demo_preview_areas()
RETURNS TABLE (
  id uuid,
  name text,
  gender text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    a.id,
    a.name,
    a.gender
  FROM public.areas a
  WHERE a.deleted_at IS NULL
  ORDER BY a.name ASC;
$$;

REVOKE ALL ON FUNCTION public.get_demo_preview_areas() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_demo_preview_areas() TO anon, authenticated;

DROP FUNCTION IF EXISTS public.get_demo_preview_voters();
CREATE OR REPLACE FUNCTION public.get_demo_preview_voters()
RETURNS TABLE (
  id uuid,
  area_id uuid,
  serial_no text,
  name text,
  father_husband_name text,
  mother_name text,
  occupation text,
  birth_date text,
  address_full text,
  ward_name text,
  gender text,
  age integer,
  family_id text,
  is_starred boolean,
  slip_given boolean,
  campaign_tag text,
  voter_status text,
  follow_up_note text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    v.id,
    v.area_id,
    '***'::text AS serial_no,
    v.name,
    v.father_husband_name,
    v.mother_name,
    v.occupation,
    '**/**/****'::text AS birth_date,
    v.address_full,
    v.ward_name,
    v.gender,
    v.age,
    v.family_id::text AS family_id,
    COALESCE(v.is_starred, false) AS is_starred,
    COALESCE(v.slip_given, false) AS slip_given,
    v.campaign_tag,
    COALESCE(v.voter_status, 'active') AS voter_status,
    ''::text AS follow_up_note
  FROM public.voters v
  WHERE COALESCE(v.is_deleted, false) = false
    AND v.deleted_at IS NULL
  ORDER BY v.id ASC
  LIMIT 5000;
$$;

REVOKE ALL ON FUNCTION public.get_demo_preview_voters() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_demo_preview_voters() TO anon, authenticated;
