-- Rollback for Migration 005: Remove activity_log triggers, RPC, and table.

DROP FUNCTION IF EXISTS public.log_view_activities(jsonb);

DROP TRIGGER IF EXISTS trg_audit_opinions_changes ON public.opinions;
DROP FUNCTION IF EXISTS public.audit_opinions_changes();

DROP TRIGGER IF EXISTS trg_audit_uploads_changes ON public.uploads;
DROP FUNCTION IF EXISTS public.audit_uploads_changes();

DROP TRIGGER IF EXISTS trg_audit_areas_changes ON public.areas;
DROP FUNCTION IF EXISTS public.audit_areas_changes();

DROP TRIGGER IF EXISTS trg_audit_users_role_changes ON public.users;
DROP FUNCTION IF EXISTS public.audit_users_role_changes();

DROP TRIGGER IF EXISTS trg_audit_voters_changes ON public.voters;
DROP FUNCTION IF EXISTS public.audit_voters_changes();

DROP TRIGGER IF EXISTS trg_prevent_activity_log_mutation ON public.activity_log;
DROP FUNCTION IF EXISTS public.prevent_activity_log_mutation();

DROP INDEX IF EXISTS idx_activity_log_action;
DROP INDEX IF EXISTS idx_activity_log_actor;
DROP INDEX IF EXISTS idx_activity_log_created_at;
DROP TABLE IF EXISTS public.activity_log;
