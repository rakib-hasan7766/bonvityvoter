-- Migration 010: Web Push subscriptions table and secure upsert/delete RPCs

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  role text NOT NULL DEFAULT 'public',
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user_id
  ON public.push_subscriptions(user_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_role
  ON public.push_subscriptions(role);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Only service_role reads/deletes all subscriptions from Next.js API routes;
-- clients use the SECURITY DEFINER RPCs below.
DROP POLICY IF EXISTS "No direct public select on push_subscriptions" ON public.push_subscriptions;

CREATE OR REPLACE FUNCTION public.upsert_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_user_agent text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := 'public';
  v_id uuid;
BEGIN
  IF trim(COALESCE(p_endpoint, '')) = '' OR trim(COALESCE(p_p256dh, '')) = '' OR trim(COALESCE(p_auth, '')) = '' THEN
    RAISE EXCEPTION 'Invalid push subscription payload';
  END IF;

  IF v_uid IS NOT NULL THEN
    SELECT COALESCE(role, 'user') INTO v_role
    FROM public.users
    WHERE id = v_uid
    LIMIT 1;
    v_role := COALESCE(v_role, 'user');
  END IF;

  INSERT INTO public.push_subscriptions (
    user_id,
    role,
    endpoint,
    p256dh,
    auth,
    user_agent,
    updated_at
  )
  VALUES (
    v_uid,
    v_role,
    trim(p_endpoint),
    trim(p_p256dh),
    trim(p_auth),
    NULLIF(trim(COALESCE(p_user_agent, '')), ''),
    now()
  )
  ON CONFLICT (endpoint) DO UPDATE SET
    user_id = COALESCE(EXCLUDED.user_id, public.push_subscriptions.user_id),
    role = CASE
      WHEN EXCLUDED.user_id IS NOT NULL THEN EXCLUDED.role
      ELSE public.push_subscriptions.role
    END,
    p256dh = EXCLUDED.p256dh,
    auth = EXCLUDED.auth,
    user_agent = COALESCE(EXCLUDED.user_agent, public.push_subscriptions.user_agent),
    updated_at = now()
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_push_subscription(p_endpoint text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.push_subscriptions
  WHERE endpoint = trim(COALESCE(p_endpoint, ''));
END;
$$;

GRANT EXECUTE ON FUNCTION public.upsert_push_subscription(text, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_push_subscription(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
