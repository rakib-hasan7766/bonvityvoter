-- Allow sender to edit/unsend their own inbox_messages within 1 minute (+ buffer)
ALTER TABLE public.inbox_messages
  ADD COLUMN IF NOT EXISTS edited_at timestamptz;

DROP POLICY IF EXISTS inbox_messages_sender_unsend ON public.inbox_messages;
CREATE POLICY inbox_messages_sender_unsend
  ON public.inbox_messages
  FOR DELETE
  TO authenticated
  USING (
    sender_id = auth.uid()
    AND (now() - created_at) <= interval '90 seconds'
  );
