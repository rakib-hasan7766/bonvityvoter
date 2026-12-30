-- Public read-only masked preview RPC for Demo Mode ("live website view" without serial_no or birth_date)
CREATE OR REPLACE FUNCTION public.get_demo_preview_voters()
RETURNS TABLE (
  id bigint,
  area_id bigint,
  serial_no text,
  name text,
  voter_no text,
  father_name text,
  mother_name text,
  profession text,
  birth_date text,
  address text,
  status text,
  voter_tag text,
  note text,
  slip_given boolean,
  is_starred boolean,
  phone text,
  gender text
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
    v.voter_no,
    v.father_name,
    v.mother_name,
    v.profession,
    '**/**/****'::text AS birth_date,
    v.address,
    v.status,
    v.voter_tag,
    ''::text AS note,
    COALESCE(v.slip_given, false) AS slip_given,
    COALESCE(v.is_starred, false) AS is_starred,
    ''::text AS phone,
    v.gender
  FROM public.voters v
  ORDER BY v.id ASC
  LIMIT 500;
$$;

REVOKE ALL ON FUNCTION public.get_demo_preview_voters() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_demo_preview_voters() TO anon, authenticated;
