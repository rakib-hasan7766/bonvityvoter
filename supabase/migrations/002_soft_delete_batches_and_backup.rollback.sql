-- Rollback for Migration 002: Remove soft-delete RPCs, columns, and delete_batches table.

DROP FUNCTION IF EXISTS public.export_voters_backup(uuid);
DROP FUNCTION IF EXISTS public.purge_expired_delete_batches();
DROP FUNCTION IF EXISTS public.purge_delete_batch(uuid);
DROP FUNCTION IF EXISTS public.restore_delete_batch(uuid);
DROP FUNCTION IF EXISTS public.soft_delete_upload(uuid);
DROP FUNCTION IF EXISTS public.soft_delete_area(uuid);
DROP FUNCTION IF EXISTS public.soft_delete_all_data();
DROP FUNCTION IF EXISTS public.current_user_role();

DROP INDEX IF EXISTS idx_voters_delete_batch;
DROP INDEX IF EXISTS idx_areas_deleted_at;
DROP INDEX IF EXISTS idx_uploads_deleted_at;

ALTER TABLE public.delete_requests
  DROP COLUMN IF EXISTS delete_batch_id,
  DROP COLUMN IF EXISTS deleted_at;

ALTER TABLE public.opinions
  DROP COLUMN IF EXISTS delete_batch_id,
  DROP COLUMN IF EXISTS deleted_at;

ALTER TABLE public.voters
  DROP COLUMN IF EXISTS delete_batch_id,
  DROP COLUMN IF EXISTS deleted_at;

ALTER TABLE public.uploads
  DROP COLUMN IF EXISTS delete_batch_id,
  DROP COLUMN IF EXISTS deleted_at;

ALTER TABLE public.areas
  DROP COLUMN IF EXISTS delete_batch_id,
  DROP COLUMN IF EXISTS deleted_at;

DROP TABLE IF EXISTS public.delete_batches;
