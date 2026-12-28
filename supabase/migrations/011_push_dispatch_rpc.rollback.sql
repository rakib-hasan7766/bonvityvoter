-- Rollback Migration 011
DROP FUNCTION IF EXISTS public.cleanup_push_subscriptions(uuid[]);
DROP FUNCTION IF EXISTS public.get_push_targets(text, uuid);
