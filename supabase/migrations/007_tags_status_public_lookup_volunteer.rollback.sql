-- Rollback for Migration 007

DROP FUNCTION IF EXISTS public.review_volunteer_application(uuid, boolean);
DROP FUNCTION IF EXISTS public.submit_volunteer_application(text, text, uuid, text, text);
DROP TABLE IF EXISTS public.volunteer_applications;

DROP FUNCTION IF EXISTS public.public_find_voter_center(text, text, text);
DROP FUNCTION IF EXISTS public.update_voter_field_meta(uuid, text, boolean, text, text);

DROP INDEX IF EXISTS idx_voters_campaign_tag;
DROP INDEX IF EXISTS idx_voters_voter_status;

ALTER TABLE public.voters
  DROP COLUMN IF EXISTS voter_status,
  DROP COLUMN IF EXISTS follow_up_note,
  DROP COLUMN IF EXISTS campaign_tag;
