-- Migration 008: Volunteer role & task/check-in portal + memorable Name-XX opinion tracking codes

-- 1. Extend volunteer_applications with generated_email
ALTER TABLE public.volunteer_applications
  ADD COLUMN IF NOT EXISTS generated_email text;

-- 2. Update submit_volunteer_application to accept optional p_user_id and p_generated_email
CREATE OR REPLACE FUNCTION public.submit_volunteer_application(
  p_name text,
  p_phone text,
  p_area_id uuid DEFAULT NULL,
  p_ward_name text DEFAULT NULL,
  p_message text DEFAULT NULL,
  p_user_id uuid DEFAULT NULL,
  p_generated_email text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_uid uuid;
BEGIN
  IF trim(COALESCE(p_name, '')) = '' OR trim(COALESCE(p_phone, '')) = '' THEN
    RAISE EXCEPTION 'Name and phone are required';
  END IF;

  v_uid := COALESCE(auth.uid(), p_user_id);

  INSERT INTO public.volunteer_applications (
    name,
    phone,
    area_id,
    ward_name,
    message,
    user_id,
    generated_email
  )
  VALUES (
    trim(p_name),
    trim(p_phone),
    p_area_id,
    NULLIF(trim(COALESCE(p_ward_name, '')), ''),
    NULLIF(trim(COALESCE(p_message, '')), ''),
    v_uid,
    NULLIF(trim(COALESCE(p_generated_email, '')), '')
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- 3. Update review_volunteer_application to promote user -> volunteer
CREATE OR REPLACE FUNCTION public.review_volunteer_application(
  p_application_id uuid,
  p_approve boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := public.current_user_role();
  v_app public.volunteer_applications%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR v_role NOT IN ('admin', 'super_admin') THEN
    RAISE EXCEPTION 'Permission denied: admin or super_admin required';
  END IF;

  SELECT * INTO v_app
  FROM public.volunteer_applications
  WHERE id = p_application_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found';
  END IF;

  UPDATE public.volunteer_applications
  SET
    status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,
    reviewed_by = v_uid,
    reviewed_at = now()
  WHERE id = p_application_id;

  IF p_approve AND v_app.user_id IS NOT NULL THEN
    UPDATE public.users
    SET role = 'volunteer'
    WHERE id = v_app.user_id AND role = 'user';

    IF v_app.area_id IS NOT NULL THEN
      INSERT INTO public.manager_areas (manager_id, area_id)
      SELECT v_app.user_id, v_app.area_id
      WHERE NOT EXISTS (
        SELECT 1 FROM public.manager_areas
        WHERE manager_id = v_app.user_id AND area_id = v_app.area_id
      );
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'id', p_application_id,
    'status', CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END
  );
END;
$$;

-- 4. Volunteer tasks table (assigned by admin / super_admin)
CREATE TABLE IF NOT EXISTS public.volunteer_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  volunteer_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  area_id uuid REFERENCES public.areas(id) ON DELETE SET NULL,
  ward_name text,
  title text NOT NULL,
  task_type text NOT NULL DEFAULT 'slip' CHECK (task_type IN ('slip', 'campaign', 'center_support', 'transport', 'survey', 'other')),
  description text,
  target_count int NOT NULL DEFAULT 20,
  completed_count int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  due_date date,
  assigned_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  volunteer_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.volunteer_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage all volunteer_tasks" ON public.volunteer_tasks;
CREATE POLICY "Admins manage all volunteer_tasks"
ON public.volunteer_tasks
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid() AND u.role IN ('admin', 'super_admin')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid() AND u.role IN ('admin', 'super_admin')
  )
);

DROP POLICY IF EXISTS "Volunteers read own tasks" ON public.volunteer_tasks;
CREATE POLICY "Volunteers read own tasks"
ON public.volunteer_tasks
FOR SELECT
TO authenticated
USING (volunteer_id = auth.uid());

DROP POLICY IF EXISTS "Volunteers update own tasks" ON public.volunteer_tasks;
CREATE POLICY "Volunteers update own tasks"
ON public.volunteer_tasks
FOR UPDATE
TO authenticated
USING (volunteer_id = auth.uid())
WITH CHECK (volunteer_id = auth.uid());

-- 5. Volunteer daily check-ins table
CREATE TABLE IF NOT EXISTS public.volunteer_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  volunteer_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  checkin_date date NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Dhaka')::date,
  slips_distributed int NOT NULL DEFAULT 0,
  houses_visited int NOT NULL DEFAULT 0,
  voters_assisted int NOT NULL DEFAULT 0,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.volunteer_checkins ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage all volunteer_checkins" ON public.volunteer_checkins;
CREATE POLICY "Admins manage all volunteer_checkins"
ON public.volunteer_checkins
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid() AND u.role IN ('admin', 'super_admin')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid() AND u.role IN ('admin', 'super_admin')
  )
);

DROP POLICY IF EXISTS "Volunteers manage own checkins" ON public.volunteer_checkins;
CREATE POLICY "Volunteers manage own checkins"
ON public.volunteer_checkins
FOR ALL
TO authenticated
USING (volunteer_id = auth.uid())
WITH CHECK (volunteer_id = auth.uid());

-- 6. Memorable opinion tracking codes: FirstName-XX (name + 2 digits)
CREATE OR REPLACE FUNCTION public.generate_opinion_tracking_code(p_name text DEFAULT NULL)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  v_clean text;
  v_prefix text;
  v_digits text;
  v_code text;
  v_tries int := 0;
BEGIN
  v_clean := regexp_replace(trim(COALESCE(p_name, '')), '\s+', ' ', 'g');
  v_prefix := split_part(v_clean, ' ', 1);
  v_prefix := regexp_replace(v_prefix, '[^[:alnum:]\u0980-\u09FF]+', '', 'g');
  IF v_prefix IS NULL OR length(v_prefix) = 0 THEN
    v_prefix := 'BV';
  ELSIF length(v_prefix) > 12 THEN
    v_prefix := substr(v_prefix, 1, 12);
  END IF;

  LOOP
    v_tries := v_tries + 1;
    IF v_tries <= 40 THEN
      v_digits := lpad((10 + floor(random() * 90)::int)::text, 2, '0');
    ELSE
      v_digits := lpad((100 + floor(random() * 900)::int)::text, 3, '0');
    END IF;
    v_code := v_prefix || '-' || v_digits;
    EXIT WHEN NOT EXISTS (
      SELECT 1 FROM public.opinions WHERE lower(tracking_code) = lower(v_code)
    );
  END LOOP;

  RETURN v_code;
END;
$$;

CREATE OR REPLACE FUNCTION public.opinions_before_insert()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.tracking_code IS NULL OR NEW.tracking_code = '' THEN
    NEW.tracking_code := public.generate_opinion_tracking_code(NEW.name);
  END IF;

  IF NEW.status IS NULL OR NEW.status IN ('', 'unread') THEN
    NEW.status := 'নতুন';
  ELSIF NEW.status = 'read' THEN
    NEW.status := 'চলছে';
  END IF;

  IF NEW.user_id IS NULL AND auth.uid() IS NOT NULL THEN
    NEW.user_id := auth.uid();
  END IF;

  NEW.updated_at := COALESCE(NEW.updated_at, now());
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.lookup_opinion_status(
  p_tracking_code text,
  p_phone text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.opinions%ROWTYPE;
BEGIN
  IF trim(COALESCE(p_tracking_code, '')) = '' THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  SELECT * INTO v_row
  FROM public.opinions
  WHERE lower(trim(tracking_code)) = lower(trim(p_tracking_code))
    AND deleted_at IS NULL
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('found', false);
  END IF;

  IF COALESCE(trim(v_row.phone), '') <> '' THEN
    IF trim(COALESCE(p_phone, '')) = '' OR trim(p_phone) <> trim(v_row.phone) THEN
      RETURN jsonb_build_object('found', false, 'phone_required', true);
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'found', true,
    'tracking_code', v_row.tracking_code,
    'status', v_row.status,
    'admin_reply', v_row.admin_reply,
    'created_at', v_row.created_at,
    'updated_at', v_row.updated_at
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_volunteer_application(text, text, uuid, text, text, uuid, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lookup_opinion_status(text, text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
