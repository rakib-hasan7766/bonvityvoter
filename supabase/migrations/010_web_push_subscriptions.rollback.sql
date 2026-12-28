-- Rollback Migration 010
DROP FUNCTION IF EXISTS public.delete_push_subscription(text);
DROP FUNCTION IF EXISTS public.upsert_push_subscription(text, text, text, text);
DROP TABLE IF EXISTS public.push_subscriptions;
