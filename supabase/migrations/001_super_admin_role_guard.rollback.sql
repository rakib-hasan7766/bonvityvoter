-- Rollback for Migration 001: Remove users.role guard trigger and function.

DROP TRIGGER IF EXISTS trg_guard_user_role_change ON public.users;
DROP FUNCTION IF EXISTS public.guard_user_role_change();
