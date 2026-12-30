-- Public RPC (anon + authenticated): Lookup voting center & serial by name + father name + mother name (no birth year required)
CREATE OR REPLACE FUNCTION public.public_find_voter_center_by_parents(
  p_name text,
  p_father_name text,
  p_mother_name text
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
  v_father text := trim(COALESCE(p_father_name, ''));
  v_mother text := trim(COALESCE(p_mother_name, ''));
BEGIN
  IF v_name = '' OR v_father = '' OR v_mother = '' THEN
    RAISE EXCEPTION 'Name, father name, and mother name are required';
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
    AND COALESCE(v.father_husband_name, '') ILIKE '%' || v_father || '%'
    AND COALESCE(v.mother_name, '') ILIKE '%' || v_mother || '%'
  ORDER BY v.serial_no, v.id
  LIMIT 5;
END;
$$;

GRANT EXECUTE ON FUNCTION public.public_find_voter_center_by_parents(text, text, text) TO anon, authenticated;
