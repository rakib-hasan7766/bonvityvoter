-- Migration 005: Immutable activity_log table, DB audit triggers, and batched client view-log RPC.

-- 1. activity_log table
CREATE TABLE IF NOT EXISTS public.activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor uuid REFERENCES public.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_log_created_at
  ON public.activity_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_log_actor
  ON public.activity_log(actor) WHERE actor IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_activity_log_action
  ON public.activity_log(action);

ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view activity_log" ON public.activity_log;
CREATE POLICY "Admins can view activity_log"
ON public.activity_log
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid()
      AND u.role IN ('admin', 'super_admin')
  )
);

-- Append-only guard: prevent UPDATE or DELETE on activity_log
CREATE OR REPLACE FUNCTION public.prevent_activity_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'activity_log is append-only and cannot be modified or deleted';
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_activity_log_mutation ON public.activity_log;
CREATE TRIGGER trg_prevent_activity_log_mutation
BEFORE UPDATE OR DELETE ON public.activity_log
FOR EACH ROW
EXECUTE FUNCTION public.prevent_activity_log_mutation();

-- 2. Audit trigger functions
CREATE OR REPLACE FUNCTION public.audit_voters_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_action text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.activity_log (actor, action, entity, entity_id, details)
    VALUES (
      v_actor,
      'insert',
      'voters',
      NEW.id::text,
      jsonb_build_object('name', NEW.name, 'serial_no', NEW.serial_no, 'area_id', NEW.area_id)
    );
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    -- Skip per-row log during batch purge if already tracked by delete_batches
    IF OLD.delete_batch_id IS NULL THEN
      INSERT INTO public.activity_log (actor, action, entity, entity_id, details)
      VALUES (
        v_actor,
        'delete',
        'voters',
        OLD.id::text,
        jsonb_build_object('name', OLD.name, 'serial_no', OLD.serial_no, 'area_id', OLD.area_id)
      );
    END IF;
    RETURN OLD;
  END IF;

  -- TG_OP = 'UPDATE'
  IF NEW.delete_batch_id IS DISTINCT FROM OLD.delete_batch_id THEN
    -- Batch soft-delete / restore is logged once via delete_batches
    RETURN NEW;
  END IF;

  IF NEW.is_deleted IS DISTINCT FROM OLD.is_deleted AND NEW.is_deleted = true THEN
    v_action := 'soft_delete';
  ELSIF NEW.slip_given IS DISTINCT FROM OLD.slip_given THEN
    v_action := CASE WHEN NEW.slip_given THEN 'slip_given' ELSE 'slip_removed' END;
  ELSIF NEW.is_starred IS DISTINCT FROM OLD.is_starred THEN
    v_action := CASE WHEN NEW.is_starred THEN 'star' ELSE 'unstar' END;
  ELSE
    v_action := 'update';
  END IF;

  INSERT INTO public.activity_log (actor, action, entity, entity_id, details)
  VALUES (
    COALESCE(v_actor, NEW.slip_given_by),
    v_action,
    'voters',
    NEW.id::text,
    jsonb_build_object('name', NEW.name, 'serial_no', NEW.serial_no, 'area_id', NEW.area_id)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_voters_changes ON public.voters;
CREATE TRIGGER trg_audit_voters_changes
AFTER INSERT OR UPDATE OR DELETE ON public.voters
FOR EACH ROW
EXECUTE FUNCTION public.audit_voters_changes();

CREATE OR REPLACE FUNCTION public.audit_users_role_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    INSERT INTO public.activity_log (actor, action, entity, entity_id, details)
    VALUES (
      auth.uid(),
      'role_change',
      'users',
      NEW.id::text,
      jsonb_build_object('name', NEW.name, 'email', NEW.email, 'old_role', OLD.role, 'new_role', NEW.role)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_users_role_changes ON public.users;
CREATE TRIGGER trg_audit_users_role_changes
AFTER UPDATE OF role ON public.users
FOR EACH ROW
EXECUTE FUNCTION public.audit_users_role_changes();

CREATE OR REPLACE FUNCTION public.audit_areas_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_action text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.activity_log (actor, action, entity, entity_id, details)
    VALUES (auth.uid(), 'insert', 'areas', NEW.id::text, jsonb_build_object('name', NEW.name));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.activity_log (actor, action, entity, entity_id, details)
    VALUES (auth.uid(), 'delete', 'areas', OLD.id::text, jsonb_build_object('name', OLD.name));
    RETURN OLD;
  END IF;

  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
    v_action := 'soft_delete';
  ELSIF OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL THEN
    v_action := 'restore';
  ELSE
    v_action := 'update';
  END IF;

  INSERT INTO public.activity_log (actor, action, entity, entity_id, details)
  VALUES (
    auth.uid(),
    v_action,
    'areas',
    NEW.id::text,
    jsonb_build_object('old_name', OLD.name, 'name', NEW.name)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_areas_changes ON public.areas;
CREATE TRIGGER trg_audit_areas_changes
AFTER INSERT OR UPDATE OR DELETE ON public.areas
FOR EACH ROW
EXECUTE FUNCTION public.audit_areas_changes();

CREATE OR REPLACE FUNCTION public.audit_uploads_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_action text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.activity_log (actor, action, entity, entity_id, details)
    VALUES (
      COALESCE(auth.uid(), NEW.uploaded_by),
      'insert',
      'uploads',
      NEW.id::text,
      jsonb_build_object('filename', NEW.filename, 'area_id', NEW.area_id, 'gender', NEW.gender)
    );
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.activity_log (actor, action, entity, entity_id, details)
    VALUES (
      auth.uid(),
      'delete',
      'uploads',
      OLD.id::text,
      jsonb_build_object('filename', OLD.filename, 'row_count', OLD.row_count)
    );
    RETURN OLD;
  END IF;

  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
    v_action := 'soft_delete';
  ELSIF OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL THEN
    v_action := 'restore';
  ELSE
    -- Ignore row_count-only updates right after insert
    IF NEW.row_count IS DISTINCT FROM OLD.row_count THEN
      RETURN NEW;
    END IF;
    v_action := 'update';
  END IF;

  INSERT INTO public.activity_log (actor, action, entity, entity_id, details)
  VALUES (
    auth.uid(),
    v_action,
    'uploads',
    NEW.id::text,
    jsonb_build_object('filename', NEW.filename, 'row_count', NEW.row_count)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_uploads_changes ON public.uploads;
CREATE TRIGGER trg_audit_uploads_changes
AFTER INSERT OR UPDATE OR DELETE ON public.uploads
FOR EACH ROW
EXECUTE FUNCTION public.audit_uploads_changes();

CREATE OR REPLACE FUNCTION public.audit_opinions_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_action text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.activity_log (actor, action, entity, entity_id, details)
    VALUES (
      COALESCE(auth.uid(), NEW.user_id),
      'insert',
      'opinions',
      NEW.id::text,
      jsonb_build_object('tracking_code', NEW.tracking_code, 'name', NEW.name)
    );
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.activity_log (actor, action, entity, entity_id, details)
    VALUES (
      auth.uid(),
      'delete',
      'opinions',
      OLD.id::text,
      jsonb_build_object('tracking_code', OLD.tracking_code, 'name', OLD.name)
    );
    RETURN OLD;
  END IF;

  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
    v_action := 'soft_delete';
  ELSIF OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS NULL THEN
    v_action := 'restore';
  ELSE
    v_action := 'update';
  END IF;

  INSERT INTO public.activity_log (actor, action, entity, entity_id, details)
  VALUES (
    auth.uid(),
    v_action,
    'opinions',
    NEW.id::text,
    jsonb_build_object(
      'tracking_code', NEW.tracking_code,
      'status', NEW.status,
      'assigned_to', NEW.assigned_to
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_opinions_changes ON public.opinions;
CREATE TRIGGER trg_audit_opinions_changes
AFTER INSERT OR UPDATE OR DELETE ON public.opinions
FOR EACH ROW
EXECUTE FUNCTION public.audit_opinions_changes();

-- 3. Batched client view-activity RPC (search, card_open)
CREATE OR REPLACE FUNCTION public.log_view_activities(p_events jsonb)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_item jsonb;
  v_action text;
  v_count int := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN 0;
  END IF;

  IF p_events IS NULL OR jsonb_typeof(p_events) <> 'array' THEN
    RETURN 0;
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_events)
  LOOP
    v_action := v_item->>'action';
    IF v_action NOT IN ('search', 'card_open') THEN
      CONTINUE;
    END IF;

    INSERT INTO public.activity_log (actor, action, entity, entity_id, details, created_at)
    VALUES (
      v_uid,
      v_action,
      COALESCE(NULLIF(v_item->>'entity', ''), 'voters'),
      NULLIF(v_item->>'entity_id', ''),
      COALESCE(v_item->'details', '{}'::jsonb),
      COALESCE((v_item->>'created_at')::timestamptz, now())
    );
    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.log_view_activities(jsonb) TO authenticated;
NOTIFY pgrst, 'reload schema';
