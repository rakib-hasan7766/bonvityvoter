-- Add assigned_to to volunteer_applications so Admin/Super Admin can transfer applications to Managers
ALTER TABLE public.volunteer_applications
  ADD COLUMN IF NOT EXISTS assigned_to uuid REFERENCES public.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_volunteer_applications_assigned_to
  ON public.volunteer_applications(assigned_to)
  WHERE assigned_to IS NOT NULL;

DROP POLICY IF EXISTS volunteer_applications_manager_select ON public.volunteer_applications;
CREATE POLICY volunteer_applications_manager_select
  ON public.volunteer_applications
  FOR SELECT
  TO authenticated
  USING (
    assigned_to = auth.uid()
    OR public.current_user_role() IN ('admin', 'super_admin')
  );

DROP POLICY IF EXISTS volunteer_applications_manager_update ON public.volunteer_applications;
CREATE POLICY volunteer_applications_manager_update
  ON public.volunteer_applications
  FOR UPDATE
  TO authenticated
  USING (
    assigned_to = auth.uid()
    OR public.current_user_role() IN ('admin', 'super_admin')
  )
  WITH CHECK (
    assigned_to = auth.uid()
    OR public.current_user_role() IN ('admin', 'super_admin')
  );
