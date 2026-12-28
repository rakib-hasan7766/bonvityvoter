-- Rollback Migration 009
DROP POLICY IF EXISTS "Users read own or admin reads all" ON public.users;
DROP POLICY IF EXISTS "Admins can update users" ON public.users;
