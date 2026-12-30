-- Single active device / single session per user enforcement
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS active_session_token text,
  ADD COLUMN IF NOT EXISTS active_session_updated_at timestamptz;

CREATE OR REPLACE FUNCTION public.claim_active_session(p_token text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR trim(COALESCE(p_token, '')) = '' THEN
    RETURN;
  END IF;
  UPDATE public.users
  SET active_session_token = trim(p_token),
      active_session_updated_at = now()
  WHERE id = auth.uid();
END;
$$;

GRANT EXECUTE ON FUNCTION public.claim_active_session(text) TO authenticated;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.users;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
