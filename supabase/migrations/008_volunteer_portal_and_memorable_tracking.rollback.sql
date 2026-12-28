-- Rollback Migration 008
DROP TABLE IF EXISTS public.volunteer_checkins;
DROP TABLE IF EXISTS public.volunteer_tasks;
ALTER TABLE public.volunteer_applications DROP COLUMN IF EXISTS generated_email;
