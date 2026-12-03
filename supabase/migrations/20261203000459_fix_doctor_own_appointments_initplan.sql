-- Wrap current_setting(...) directly in a scalar SELECT InitPlan so Postgres evaluates it
-- once per statement and satisfies Supabase's 0003_auth_rls_initplan performance advisor.

BEGIN;

ALTER POLICY doctor_own_appointments ON public.orientaciones_citas
  USING (doctor_id = nullif((SELECT current_setting('cado.doctor_id', true)), '')::uuid);

NOTIFY pgrst, 'reload schema';

COMMIT;
