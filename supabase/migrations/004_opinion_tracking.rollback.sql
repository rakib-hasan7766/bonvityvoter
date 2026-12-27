-- Rollback for Migration 004: Remove opinion tracking RPCs, triggers, and columns.

DROP FUNCTION IF EXISTS public.get_my_opinions();
DROP FUNCTION IF EXISTS public.update_opinion_tracking(uuid, text, uuid, boolean, text);
DROP FUNCTION IF EXISTS public.lookup_opinion_status(text, text);
DROP FUNCTION IF EXISTS public.submit_opinion(text, text, text);

DROP TRIGGER IF EXISTS trg_opinions_before_update ON public.opinions;
DROP FUNCTION IF EXISTS public.opinions_before_update();

DROP TRIGGER IF EXISTS trg_opinions_before_insert ON public.opinions;
DROP FUNCTION IF EXISTS public.opinions_before_insert();
DROP FUNCTION IF EXISTS public.generate_opinion_tracking_code();

DROP INDEX IF EXISTS idx_opinions_user_id;
DROP INDEX IF EXISTS idx_opinions_assigned_to;
DROP INDEX IF EXISTS idx_opinions_tracking_code;

ALTER TABLE public.opinions
  DROP COLUMN IF EXISTS updated_at,
  DROP COLUMN IF EXISTS user_id,
  DROP COLUMN IF EXISTS admin_reply,
  DROP COLUMN IF EXISTS assigned_to,
  DROP COLUMN IF EXISTS tracking_code;
