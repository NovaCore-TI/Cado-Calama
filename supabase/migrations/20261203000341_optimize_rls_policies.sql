-- Optimize RLS policies on public.app_live_revisions (eliminates multiple_permissive_policies)
-- and public.orientaciones_citas while preserving identical access semantics.

BEGIN;

ALTER POLICY doctor_own_appointments ON public.orientaciones_citas
  USING (doctor_id = (SELECT nullif(current_setting('cado.doctor_id', true), '')::uuid));

ALTER POLICY public_live_revisions ON public.app_live_revisions
  TO anon;

ALTER POLICY professional_live_revisions ON public.app_live_revisions
  USING (
    audience = 'public'
    OR (
      audience IN ('doctor', 'staff')
      AND EXISTS (
        SELECT 1
        FROM public.doctores d
        WHERE d.auth_user_id = (SELECT auth.uid())
          AND d.activo
          AND (audience = 'staff' OR d.id = doctor_id)
      )
    )
  );

NOTIFY pgrst, 'reload schema';

COMMIT;
