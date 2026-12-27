-- Rollback for Migration 003: Remove sync_slip_events RPC and slip_events table.

DROP FUNCTION IF EXISTS public.sync_slip_events(jsonb);
DROP INDEX IF EXISTS idx_slip_events_voter_acted_at;
DROP INDEX IF EXISTS idx_slip_events_client_event_id;
DROP TABLE IF EXISTS public.slip_events;
