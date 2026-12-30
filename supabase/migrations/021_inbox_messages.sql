-- Messenger-style 1-on-1 Inbox between Users/Volunteers/Managers and Admin/Super Admin
CREATE TABLE IF NOT EXISTS public.inbox_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  sender_role text NOT NULL DEFAULT 'user',
  message text NOT NULL,
  is_read_by_admin boolean NOT NULL DEFAULT false,
  is_read_by_user boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inbox_messages_user_created
  ON public.inbox_messages(user_id, created_at);

ALTER TABLE public.inbox_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS inbox_messages_select ON public.inbox_messages;
CREATE POLICY inbox_messages_select
  ON public.inbox_messages
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.current_user_role() IN ('admin', 'super_admin')
  );

DROP POLICY IF EXISTS inbox_messages_insert ON public.inbox_messages;
CREATE POLICY inbox_messages_insert
  ON public.inbox_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND (
      user_id = auth.uid()
      OR public.current_user_role() IN ('admin', 'super_admin')
    )
  );

DROP POLICY IF EXISTS inbox_messages_update ON public.inbox_messages;
CREATE POLICY inbox_messages_update
  ON public.inbox_messages
  FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.current_user_role() IN ('admin', 'super_admin')
  )
  WITH CHECK (
    user_id = auth.uid()
    OR public.current_user_role() IN ('admin', 'super_admin')
  );

DROP POLICY IF EXISTS inbox_messages_super_admin_delete ON public.inbox_messages;
CREATE POLICY inbox_messages_super_admin_delete
  ON public.inbox_messages
  FOR DELETE
  TO authenticated
  USING (public.current_user_role() = 'super_admin');

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.inbox_messages;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
