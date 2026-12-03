-- Manual availability blocks (requested by the clinic, 03-12-2026).
-- The standard week keeps the 19:00, 19:15, 19:30 and 19:45 grid in the application,
-- but a professional may now add a block at any start time in 5-minute steps up to 23:45.
-- Every session lasts 15 minutes, so enabling a block that starts less than 15 minutes
-- from another available block or scheduled appointment that day is rejected.
-- Only the time rule of these three functions changes; their logic is otherwise identical
-- to their latest definitions (20261202200000 and 20261024181312).

BEGIN;

CREATE OR REPLACE FUNCTION public.upsert_doctor_block(p_doctor uuid, p_date date, p_time time, p_state text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE b public.bloques_disponibilidad;
BEGIN
  IF p_doctor IS NULL OR NOT EXISTS (SELECT 1 FROM public.doctores WHERE id = p_doctor AND activo AND auth_user_id IS NOT NULL) THEN
    RAISE EXCEPTION 'Professional access denied' USING ERRCODE = '42501';
  END IF;
  IF p_state IS NULL OR p_state NOT IN ('Disponible', 'Bloqueado') OR p_time IS NULL
    OR NOT (p_time <= '23:45'::time AND date_part('second', p_time) = 0 AND date_part('minute', p_time)::int % 5 = 0)
    OR p_date IS NULL OR (p_date + p_time) AT TIME ZONE 'America/Santiago' <= now() THEN
    RAISE EXCEPTION 'Invalid block' USING ERRCODE = '22023';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_date::text));
  -- A new available block must start at least 15 minutes away from any other available
  -- block or scheduled appointment that day, so two 15-minute sessions never overlap.
  IF p_state = 'Disponible' AND (
    EXISTS (SELECT 1 FROM public.bloques_disponibilidad
            WHERE fecha = p_date AND estado = 'Disponible' AND hora_inicio <> p_time
              AND abs(extract(epoch FROM (hora_inicio - p_time))) < 900)
    OR EXISTS (SELECT 1 FROM public.orientaciones_citas
               WHERE fecha = p_date AND estado_atencion = 'Programada' AND hora::time <> p_time
                 AND abs(extract(epoch FROM (hora::time - p_time))) < 900)
  ) THEN
    RAISE EXCEPTION 'Block overlaps another block or appointment' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO public.bloques_disponibilidad (doctor_id, fecha, hora_inicio, hora_fin, estado)
  VALUES (p_doctor, p_date, p_time, p_time + interval '15 minutes', p_state)
  ON CONFLICT (fecha, hora_inicio) DO UPDATE
    SET doctor_id = excluded.doctor_id,
        estado = excluded.estado,
        hora_fin = excluded.hora_fin
  WHERE bloques_disponibilidad.doctor_id = excluded.doctor_id
     OR bloques_disponibilidad.doctor_id IS NULL
  RETURNING * INTO b;
  IF NOT FOUND THEN RAISE EXCEPTION 'Block belongs to another professional' USING ERRCODE = '23505'; END IF;
  RETURN to_jsonb(b);
END;
$$;
REVOKE ALL ON FUNCTION public.upsert_doctor_block(uuid, date, time, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_doctor_block(uuid, date, time, text) TO service_role;

CREATE OR REPLACE FUNCTION public.reserve_orientation(
  p_date date,p_time time,p_name text,p_email text,p_phone text,p_code text,p_token text,
  p_questionnaire uuid DEFAULT NULL,p_comfort jsonb DEFAULT '{}'::jsonb
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE b public.bloques_disponibilidad; q public.cuestionarios_perfilamiento;
  patient uuid; appointment public.orientaciones_citas;
BEGIN
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_date::text));
  IF NOT (p_time <= '23:45'::time AND date_part('second', p_time) = 0 AND date_part('minute', p_time)::int % 5 = 0)
     OR (p_date+p_time) AT TIME ZONE 'America/Santiago' <= now()
     OR length(trim(p_name)) NOT BETWEEN 3 AND 120
     OR p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     OR length(p_email)>254 OR p_phone !~ '^[+0-9 ()-]{8,25}$'
     OR p_token !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Invalid booking' USING ERRCODE='22023'; END IF;
  SELECT * INTO b FROM public.bloques_disponibilidad WHERE fecha=p_date AND hora_inicio=p_time FOR UPDATE;
  IF NOT FOUND OR b.estado<>'Disponible' OR b.doctor_id IS NULL
     OR EXISTS(SELECT 1 FROM public.fechas_bloqueadas WHERE fecha=p_date AND doctor_id=b.doctor_id)
     OR NOT EXISTS(SELECT 1 FROM public.doctores WHERE id=b.doctor_id AND activo AND auth_user_id IS NOT NULL)
  THEN RAISE EXCEPTION 'Block unavailable' USING ERRCODE='P0001'; END IF;
  IF EXISTS(SELECT 1 FROM public.orientaciones_citas WHERE fecha=p_date AND hora::time=p_time AND estado_atencion='Programada')
  THEN RAISE EXCEPTION 'Block occupied' USING ERRCODE='23505'; END IF;
  IF p_questionnaire IS NOT NULL THEN
    SELECT * INTO q FROM public.cuestionarios_perfilamiento WHERE id=p_questionnaire FOR UPDATE;
    IF NOT FOUND OR q.paciente_id IS NOT NULL OR NOT q.consentimiento_privacidad THEN RAISE EXCEPTION 'Invalid questionnaire' USING ERRCODE='22023'; END IF;
  END IF;
  INSERT INTO public.pacientes(nombre_completo,email,telefono) VALUES(trim(p_name),trim(p_email),trim(p_phone)) RETURNING id INTO patient;
  IF p_questionnaire IS NOT NULL THEN UPDATE public.cuestionarios_perfilamiento SET paciente_id=patient,draft_access_token=NULL WHERE id=p_questionnaire; END IF;
  INSERT INTO public.orientaciones_citas(codigo,doctor_id,paciente_id,bloque_id,cuestionario_id,nombre_paciente,email_paciente,telefono_paciente,fecha,hora,preferencias_confort,token_gestion,estado_sync,consentimiento_privacidad,consentimiento_fecha)
  VALUES(p_code,b.doctor_id,patient,b.id,p_questionnaire,trim(p_name),trim(p_email),trim(p_phone),p_date,to_char(p_time,'HH24:MI'),p_comfort,p_token,'Pendiente_Reintento',true,now()) RETURNING * INTO appointment;
  RETURN to_jsonb(appointment);
END $$;
REVOKE ALL ON FUNCTION public.reserve_orientation(date,time,text,text,text,text,text,uuid,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_orientation(date,time,text,text,text,text,text,uuid,jsonb) TO service_role;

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
   OR EXISTS (SELECT 1 FROM public.fechas_bloqueadas WHERE fecha = p_date AND doctor_id = b.doctor_id) THEN
   RAISE EXCEPTION 'Block unavailable' USING ERRCODE = 'P0001'; END IF;
  IF EXISTS (SELECT 1 FROM public.orientaciones_citas WHERE fecha = p_date AND hora::time = p_time AND estado_atencion = 'Programada' AND id <> a.id) THEN
   RAISE EXCEPTION 'Block occupied' USING ERRCODE = '23505'; END IF;
  UPDATE public.orientaciones_citas SET fecha = p_date, hora = to_char(p_time, 'HH24:MI'), bloque_id = b.id, estado_sync = 'Pendiente_Reintento', sync_lock_until = NULL WHERE id = a.id RETURNING * INTO a;
 ELSIF p_action = 'cancelar' THEN
  UPDATE public.orientaciones_citas SET estado_atencion = 'Cancelada', estado_sync = 'Pendiente_Reintento', sync_lock_until = NULL WHERE id = a.id RETURNING * INTO a;
 ELSIF p_doctor IS NOT NULL AND p_action = 'estado' THEN
  IF p_state NOT IN ('Programada', 'Realizada', 'No asistió', 'Cancelada') OR p_state IS NULL THEN RAISE EXCEPTION 'Invalid state' USING ERRCODE = '22023'; END IF;
  IF a.estado_atencion <> 'Programada' AND p_state = 'Programada' THEN RAISE EXCEPTION 'Cannot reopen appointment' USING ERRCODE = 'P0001'; END IF;
  IF a.estado_atencion = 'Cancelada' AND p_state <> 'Cancelada' THEN RAISE EXCEPTION 'Cannot modify cancelled appointment' USING ERRCODE = 'P0001'; END IF;
  UPDATE public.orientaciones_citas SET estado_atencion = p_state,
    estado_sync = CASE WHEN p_state = 'Cancelada' THEN 'Pendiente_Reintento' ELSE estado_sync END,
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
