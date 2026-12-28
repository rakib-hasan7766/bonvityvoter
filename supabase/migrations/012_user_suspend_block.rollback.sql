-- Rollback Migration 012
DROP FUNCTION IF EXISTS public.toggle_user_suspend(uuid, boolean, text);
ALTER TABLE public.users
  DROP COLUMN IF EXISTS suspended_by,
  DROP COLUMN IF EXISTS suspended_at,
  DROP COLUMN IF EXISTS suspended_reason,
  DROP COLUMN IF EXISTS is_suspended;
