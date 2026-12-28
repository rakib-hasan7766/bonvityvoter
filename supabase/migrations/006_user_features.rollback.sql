-- Rollback for Migration 006: Remove user feature RPCs and correction columns.

DROP FUNCTION IF EXISTS public.approve_voter_correction(uuid, boolean);
DROP FUNCTION IF EXISTS public.submit_voter_correction(uuid, text, text, text);
DROP FUNCTION IF EXISTS public.find_my_voter_info(text, text, text);
DROP FUNCTION IF EXISTS public.bn_to_en_digits(text);

ALTER TABLE public.delete_requests
  DROP COLUMN IF EXISTS correction_value,
  DROP COLUMN IF EXISTS correction_field;
