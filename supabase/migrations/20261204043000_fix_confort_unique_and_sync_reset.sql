-- Fix preferencias_confort ON CONFLICT (cuestionario_id) 42P10 error and harden manage_orientation sync resets.
-- 1. A standard UNIQUE index on (cuestionario_id) allows multiple NULLs in PostgreSQL AND satisfies
--    PostgREST upsert(..., { onConflict: 'cuestionario_id' }), whereas a partial index triggers 42P10.
-- 2. manage_orientation resets intentos_sync = 0 on reschedule/cancel and verifies active doctor on reschedule.

BEGIN;

DROP INDEX IF EXISTS public.uq_preferencias_confort_cuestionario;
CREATE UNIQUE INDEX uq_preferencias_confort_cuestionario
  ON public.preferencias_confort (cuestionario_id);

CREATE OR REPLACE FUNCTION public.manage_orientation(
 p_code text, p_token text, p_doctor uuid, p_action text, p_date date DEFAULT NULL,
 p_time time DEFAULT NULL, p_state text DEFAULT NULL, p_note text DEFAULT ''
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE a public.orientaciones_citas; b public.bloques_disponibilidad; old_state text;
 old_derivation text; old_derived_at timestamptz;
BEGIN
 IF p_doctor IS NOT NULL AND (p_token IS NOT NULL OR NOT EXISTS (SELECT 1 FROM public.doctores WHERE id = p_doctor AND activo AND auth_user_id IS NOT NULL)) THEN
  RAISE EXCEPTION 'Professional access denied' USING ERRCODE = '42501'; END IF;
 SELECT * INTO a FROM public.orientaciones_citas WHERE codigo = p_code
 AND ((p_token IS NOT NULL AND token_gestion = p_token) OR (p_token IS NULL AND p_doctor = doctor_id)) FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Appointment not found' USING ERRCODE = 'P0002'; END IF;
 old_state := a.estado_atencion;
 old_derivation := a.estado_derivacion; old_derived_at := a.fecha_derivacion;
 IF p_action IN ('cancelar', 'reprogramar') AND a.estado_atencion <> 'Programada' THEN
  RAISE EXCEPTION 'Appointment is not scheduled' USING ERRCODE = 'P0001';
 END IF;
 IF p_action = 'reprogramar' THEN
  IF p_date IS NULL OR p_time IS NULL OR NOT (p_time <= '23:45'::time AND date_part('second', p_time) = 0 AND date_part('minute', p_time)::int % 5 = 0) OR (p_date + p_time) AT TIME ZONE 'America/Santiago' <= now() THEN
   RAISE EXCEPTION 'Invalid date' USING ERRCODE = '22023'; END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_date::text));
  SELECT * INTO b FROM public.bloques_disponibilidad WHERE fecha = p_date AND hora_inicio = p_time FOR UPDATE;
  IF NOT FOUND OR b.estado <> 'Disponible' OR b.doctor_id IS DISTINCT FROM a.doctor_id
   OR EXISTS (SELECT 1 FROM public.fechas_bloqueadas WHERE fecha = p_date AND doctor_id = b.doctor_id)
   OR NOT EXISTS (SELECT 1 FROM public.doctores WHERE id = b.doctor_id AND activo AND auth_user_id IS NOT NULL) THEN
   RAISE EXCEPTION 'Block unavailable' USING ERRCODE = 'P0001'; END IF;
  IF EXISTS (SELECT 1 FROM public.orientaciones_citas WHERE fecha = p_date AND hora::time = p_time AND estado_atencion = 'Programada' AND id <> a.id) THEN
   RAISE EXCEPTION 'Block occupied' USING ERRCODE = '23505'; END IF;
  UPDATE public.orientaciones_citas
     SET fecha = p_date,
         hora = to_char(p_time, 'HH24:MI'),
         bloque_id = b.id,
         estado_sync = 'Pendiente_Reintento',
         intentos_sync = 0,
         sync_lock_until = NULL
   WHERE id = a.id RETURNING * INTO a;
 ELSIF p_action = 'cancelar' THEN
  UPDATE public.orientaciones_citas
     SET estado_atencion = 'Cancelada',
         estado_sync = 'Pendiente_Reintento',
         intentos_sync = 0,
         sync_lock_until = NULL
   WHERE id = a.id RETURNING * INTO a;
 ELSIF p_doctor IS NOT NULL AND p_action = 'estado' THEN
  IF p_state NOT IN ('Programada', 'Realizada', 'No asistió', 'Cancelada') OR p_state IS NULL THEN RAISE EXCEPTION 'Invalid state' USING ERRCODE = '22023'; END IF;
  IF a.estado_atencion <> 'Programada' AND p_state = 'Programada' THEN RAISE EXCEPTION 'Cannot reopen appointment' USING ERRCODE = 'P0001'; END IF;
  IF a.estado_atencion = 'Cancelada' AND p_state <> 'Cancelada' THEN RAISE EXCEPTION 'Cannot modify cancelled appointment' USING ERRCODE = 'P0001'; END IF;
  UPDATE public.orientaciones_citas SET estado_atencion = p_state,
    estado_sync = CASE WHEN p_state = 'Cancelada' THEN 'Pendiente_Reintento' ELSE estado_sync END,
    intentos_sync = CASE WHEN p_state = 'Cancelada' THEN 0 ELSE intentos_sync END,
    sync_lock_until = CASE WHEN p_state = 'Cancelada' THEN NULL ELSE sync_lock_until END
  WHERE id = a.id RETURNING * INTO a;
 ELSIF p_doctor IS NOT NULL AND p_action = 'derivacion' THEN
  IF p_state NOT IN ('Sin derivación', 'Pendiente presencial', 'Derivada a Dentalink') OR p_state IS NULL THEN RAISE EXCEPTION 'Invalid state' USING ERRCODE = '22023'; END IF;
  UPDATE public.orientaciones_citas SET estado_derivacion = p_state, fecha_derivacion = CASE WHEN p_state = 'Derivada a Dentalink' THEN now() ELSE NULL END, notas_derivacion = left(p_note, 500) WHERE id = a.id RETURNING * INTO a;
 ELSE RAISE EXCEPTION 'Action denied' USING ERRCODE = '42501';
 END IF;
 INSERT INTO public.logs_auditoria (usuario_id, accion, entidad, entidad_id, detalle)
 VALUES (p_doctor, p_action, 'orientaciones_citas', a.codigo, jsonb_build_object('previous_state', old_state, 'state', a.estado_atencion, 'previous_derivation', old_derivation, 'previous_derived_at', old_derived_at, 'derivation', a.estado_derivacion, 'date', a.fecha, 'time', a.hora, 'note', left(p_note, 500))::text);
 RETURN to_jsonb(a);
END;
$$;
REVOKE ALL ON FUNCTION public.manage_orientation(text, text, uuid, text, date, time, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.manage_orientation(text, text, uuid, text, date, time, text, text) TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
