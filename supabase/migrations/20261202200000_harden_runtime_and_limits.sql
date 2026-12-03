-- Runtime hardening, public rate limiting, comfort uniqueness, canonical clinic address,
-- orphaned block recovery, clinical state-transition guard, sync partial index, and
-- optimized Realtime notifications.
BEGIN;

-- 1. Persistent public rate limiter owned by cado_auth_limiter (NOLOGIN NOBYPASSRLS).
CREATE TABLE IF NOT EXISTS cado_security.rate_limits (
  identifier text PRIMARY KEY CHECK (length(identifier) BETWEEN 1 AND 160),
  hits integer NOT NULL DEFAULT 0 CHECK (hits >= 0),
  window_start timestamptz NOT NULL DEFAULT now(),
  blocked_until timestamptz
);
ALTER TABLE cado_security.rate_limits ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS rate_limits_window_idx ON cado_security.rate_limits (window_start);
REVOKE ALL ON cado_security.rate_limits FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON cado_security.rate_limits TO cado_auth_limiter;
DROP POLICY IF EXISTS limiter_only ON cado_security.rate_limits;
CREATE POLICY limiter_only ON cado_security.rate_limits TO cado_auth_limiter USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  r cado_security.rate_limits%ROWTYPE;
  moment timestamptz := clock_timestamp();
  window_interval interval;
  wait_seconds integer := 0;
BEGIN
  IF p_key IS NULL OR length(p_key) NOT BETWEEN 1 AND 160
     OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 10000
     OR p_window_seconds IS NULL OR p_window_seconds NOT BETWEEN 10 AND 86400 THEN
    RAISE EXCEPTION 'Invalid rate limit parameters' USING ERRCODE = '22023';
  END IF;

  window_interval := pg_catalog.make_interval(secs => p_window_seconds);
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('cado-rl:' || p_key, 0));

  INSERT INTO cado_security.rate_limits (identifier, hits, window_start)
  VALUES (p_key, 0, moment)
  ON CONFLICT (identifier) DO NOTHING;

  SELECT * INTO r FROM cado_security.rate_limits WHERE identifier = p_key FOR UPDATE;

  IF r.blocked_until > moment THEN
    wait_seconds := greatest(1, ceil(extract(epoch FROM r.blocked_until - moment))::integer);
    RETURN jsonb_build_object('allowed', false, 'retry_after', wait_seconds);
  END IF;

  IF r.window_start <= moment - window_interval OR r.blocked_until <= moment THEN
    r.hits := 0;
    r.window_start := moment;
    r.blocked_until := NULL;
  END IF;

  IF r.hits >= p_limit THEN
    wait_seconds := greatest(1, ceil(extract(epoch FROM (r.window_start + window_interval) - moment))::integer);
    UPDATE cado_security.rate_limits
    SET blocked_until = r.window_start + window_interval
    WHERE identifier = p_key;
    RETURN jsonb_build_object('allowed', false, 'retry_after', wait_seconds);
  END IF;

  UPDATE cado_security.rate_limits
  SET hits = r.hits + 1,
      window_start = r.window_start,
      blocked_until = NULL
  WHERE identifier = p_key;

  -- Prune expired counters so public traffic cannot grow this table unboundedly.
  DELETE FROM cado_security.rate_limits
  WHERE identifier IN (
    SELECT identifier FROM cado_security.rate_limits
    WHERE window_start < moment - interval '1 day'
      AND coalesce(blocked_until, '-infinity'::timestamptz) < moment
    ORDER BY window_start
    LIMIT 100
    FOR UPDATE SKIP LOCKED
  );

  RETURN jsonb_build_object('allowed', true, 'retry_after', 0);
END;
$$;

GRANT USAGE, CREATE ON SCHEMA public TO cado_auth_limiter;
ALTER FUNCTION public.consume_rate_limit(text, integer, integer) OWNER TO cado_auth_limiter;
REVOKE CREATE ON SCHEMA public FROM cado_auth_limiter;
REVOKE ALL ON FUNCTION public.consume_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(text, integer, integer) TO service_role;

-- 2. Deduplicate preferencias_confort and enforce unique questionnaire ownership.
DELETE FROM public.preferencias_confort a
USING public.preferencias_confort b
WHERE a.cuestionario_id IS NOT NULL
  AND a.cuestionario_id = b.cuestionario_id
  AND (a.created_at < b.created_at OR (a.created_at = b.created_at AND a.id < b.id));

CREATE UNIQUE INDEX IF NOT EXISTS uq_preferencias_confort_cuestionario
  ON public.preferencias_confort (cuestionario_id)
  WHERE cuestionario_id IS NOT NULL;

-- 3. Align public.guias_clinicas address back to the canonical Vivar #1580, Oficina 203.
UPDATE public.guias_clinicas
SET contenido = replace(replace(replace(contenido::text,
      'Vivar #1500', 'Vivar #1580'), 'oficina 205', 'oficina 203'), 'Oficina 205', 'Oficina 203')::jsonb,
    descripcion = replace(replace(replace(descripcion,
      'Vivar #1500', 'Vivar #1580'), 'oficina 205', 'oficina 203'), 'Oficina 205', 'Oficina 203')
WHERE contenido::text LIKE '%Vivar #1500%' OR descripcion LIKE '%Vivar #1500%';

-- 4. Allow reclaiming orphaned blocks (doctor_id IS NULL) while preserving single-SAV slot ownership.
CREATE OR REPLACE FUNCTION public.upsert_doctor_block(p_doctor uuid, p_date date, p_time time, p_state text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE b public.bloques_disponibilidad;
BEGIN
  IF p_doctor IS NULL OR NOT EXISTS (SELECT 1 FROM public.doctores WHERE id = p_doctor AND activo AND auth_user_id IS NOT NULL) THEN
    RAISE EXCEPTION 'Professional access denied' USING ERRCODE = '42501';
  END IF;
  IF p_state IS NULL OR p_state NOT IN ('Disponible', 'Bloqueado') OR p_time IS NULL
    OR p_time NOT IN ('19:00'::time, '19:15'::time, '19:30'::time, '19:45'::time)
    OR p_date IS NULL OR (p_date + p_time) AT TIME ZONE 'America/Santiago' <= now() THEN
    RAISE EXCEPTION 'Invalid block' USING ERRCODE = '22023';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_date::text));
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

-- 5. Prevent modifying a cancelled appointment into Realizada or No asistió.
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
  IF p_date IS NULL OR p_time IS NULL OR p_time NOT IN ('19:00'::time, '19:15'::time, '19:30'::time, '19:45'::time) OR (p_date + p_time) AT TIME ZONE 'America/Santiago' <= now() THEN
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

-- 6. Partial index for Google Calendar retry polling.
CREATE INDEX IF NOT EXISTS idx_orientaciones_sync_pending
  ON public.orientaciones_citas (updated_at)
  WHERE estado_sync = 'Pendiente_Reintento';

-- 7. Optimize Realtime trigger: avoid unnecessary public:availability broadcasts on internal edits,
--    and emit doctor:profile revision on Google credential changes.
CREATE OR REPLACE FUNCTION cado_private.notify_app_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  before_row jsonb := CASE WHEN tg_op = 'INSERT' THEN '{}'::jsonb ELSE to_jsonb(old) END;
  after_row jsonb := CASE WHEN tg_op = 'DELETE' THEN '{}'::jsonb ELSE to_jsonb(new) END;
  changed_id uuid;
  owner_id uuid;
  owners uuid[];
  resource_name text;
BEGIN
  IF tg_table_name = 'guias_clinicas' AND tg_op = 'UPDATE' AND
     (before_row - 'descargas') = (after_row - 'descargas') THEN RETURN NULL; END IF;
  IF tg_table_name = 'orientaciones_citas' AND tg_op = 'UPDATE' AND
     (before_row - array['updated_at','sync_lock_until','sync_lease_id','intentos_sync']) =
     (after_row - array['updated_at','sync_lock_until','sync_lease_id','intentos_sync']) THEN RETURN NULL; END IF;
  IF tg_table_name = 'doctores' AND tg_op = 'UPDATE' AND
     (before_row - 'ultimo_acceso') = (after_row - 'ultimo_acceso') THEN RETURN NULL; END IF;

  IF tg_table_name IN ('bloques_disponibilidad', 'fechas_bloqueadas') THEN
    PERFORM cado_private.touch_live_revision('public', 'availability');
  ELSIF tg_table_name = 'doctores' THEN
    IF tg_op <> 'UPDATE' OR before_row->'activo' IS DISTINCT FROM after_row->'activo' THEN
      PERFORM cado_private.touch_live_revision('public', 'availability');
    END IF;
  ELSIF tg_table_name = 'orientaciones_citas' THEN
    IF tg_op IN ('INSERT', 'DELETE')
       OR before_row->'fecha' IS DISTINCT FROM after_row->'fecha'
       OR before_row->'hora' IS DISTINCT FROM after_row->'hora'
       OR ((before_row->>'estado_atencion') = 'Programada') IS DISTINCT FROM ((after_row->>'estado_atencion') = 'Programada') THEN
      PERFORM cado_private.touch_live_revision('public', 'availability');
    END IF;
  END IF;

  IF tg_table_name IN ('articulos_blog', 'testimonios') THEN
    resource_name := CASE WHEN tg_table_name = 'articulos_blog' THEN 'blog' ELSE 'testimonials' END;
    IF coalesce((before_row->>'publicado')::boolean, false) OR coalesce((after_row->>'publicado')::boolean, false) THEN
      PERFORM cado_private.touch_live_revision('public', resource_name);
    END IF;
  ELSIF tg_table_name = 'guias_clinicas' THEN
    PERFORM cado_private.touch_live_revision('staff', 'guides');
    IF (coalesce((before_row->>'activo')::boolean, false) AND before_row->>'revisado_en' IS NOT NULL)
       OR (coalesce((after_row->>'activo')::boolean, false) AND after_row->>'revisado_en' IS NOT NULL) THEN
      PERFORM cado_private.touch_live_revision('public', 'guides');
    END IF;
    RETURN NULL;
  ELSIF tg_table_name = 'preguntas_frecuentes' THEN
    IF coalesce((before_row->>'activo')::boolean, false) OR coalesce((after_row->>'activo')::boolean, false) THEN
      PERFORM cado_private.touch_live_revision('public', 'faq');
    END IF;
    RETURN NULL;
  END IF;

  IF tg_table_name IN ('cuestionarios_perfilamiento', 'preferencias_confort', 'pacientes') THEN
    changed_id := coalesce(nullif(after_row->>'id', ''), nullif(before_row->>'id', ''))::uuid;
    IF tg_table_name = 'preferencias_confort' THEN
      owners := array(SELECT DISTINCT a.doctor_id FROM public.orientaciones_citas a
        WHERE a.cuestionario_id IN (nullif(before_row->>'cuestionario_id', '')::uuid, nullif(after_row->>'cuestionario_id', '')::uuid));
    ELSIF tg_table_name = 'cuestionarios_perfilamiento' THEN
      owners := array(SELECT DISTINCT a.doctor_id FROM public.orientaciones_citas a WHERE a.cuestionario_id = changed_id);
    ELSE
      owners := array(SELECT DISTINCT a.doctor_id FROM public.orientaciones_citas a WHERE a.paciente_id = changed_id);
    END IF;
    resource_name := 'appointments';
  ELSE
    IF tg_table_name = 'articulos_blog' THEN
      owners := array[nullif(before_row->>'autor_id', '')::uuid, nullif(after_row->>'autor_id', '')::uuid];
    ELSIF tg_table_name = 'doctores' THEN
      owners := array[nullif(before_row->>'id', '')::uuid, nullif(after_row->>'id', '')::uuid];
      resource_name := 'profile';
    ELSIF tg_table_name = 'doctor_google_credentials' THEN
      owners := array[nullif(before_row->>'doctor_id', '')::uuid, nullif(after_row->>'doctor_id', '')::uuid];
      resource_name := 'profile';
    ELSE
      owners := array[nullif(before_row->>'doctor_id', '')::uuid, nullif(after_row->>'doctor_id', '')::uuid];
    END IF;
    IF resource_name IS NULL THEN
      resource_name := CASE WHEN tg_table_name = 'orientaciones_citas' THEN 'appointments' ELSE 'availability' END;
    END IF;
  END IF;
  FOR owner_id IN SELECT DISTINCT value FROM unnest(owners) value WHERE value IS NOT NULL LOOP
    IF EXISTS (SELECT 1 FROM public.doctores WHERE id = owner_id) THEN
      PERFORM cado_private.touch_live_revision('doctor', resource_name, owner_id);
    END IF;
  END LOOP;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION cado_private.notify_app_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS notify_cado_live ON public.doctor_google_credentials;
CREATE TRIGGER notify_cado_live
AFTER INSERT OR UPDATE OR DELETE ON public.doctor_google_credentials
FOR EACH ROW EXECUTE FUNCTION cado_private.notify_app_change();

-- 8. Cleanup abandoned anonymous questionnaire drafts (> 24h, never bound to a patient).
CREATE OR REPLACE FUNCTION public.cleanup_abandoned_drafts()
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE removed integer;
BEGIN
  WITH expired AS (
    SELECT id FROM public.cuestionarios_perfilamiento
    WHERE paciente_id IS NULL AND created_at < now() - interval '24 hours'
    ORDER BY created_at
    LIMIT 200
    FOR UPDATE SKIP LOCKED
  )
  DELETE FROM public.cuestionarios_perfilamiento WHERE id IN (SELECT id FROM expired);
  GET DIAGNOSTICS removed = ROW_COUNT;
  RETURN removed;
END;
$$;
REVOKE ALL ON FUNCTION public.cleanup_abandoned_drafts() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_abandoned_drafts() TO service_role;

-- 9. Keep cado_readiness() aligned with active runtime dependencies.
CREATE OR REPLACE FUNCTION public.cado_readiness() RETURNS boolean
LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
 SELECT EXISTS (SELECT 1 FROM public.doctores WHERE activo AND auth_user_id IS NOT NULL)
 AND to_regprocedure('public.reserve_orientation(date,time without time zone,text,text,text,text,text,uuid,jsonb)') IS NOT NULL
 AND to_regprocedure('public.manage_orientation(text,text,uuid,text,date,time without time zone,text,text)') IS NOT NULL
 AND to_regprocedure('public.begin_professional_login(text[])') IS NOT NULL
 AND to_regprocedure('public.consume_rate_limit(text,integer,integer)') IS NOT NULL
 AND to_regclass('public.testimonios') IS NOT NULL
 AND to_regclass('public.app_live_revisions') IS NOT NULL
 AND EXISTS (SELECT 1 FROM pg_catalog.pg_indexes WHERE schemaname = 'public' AND indexname = 'uq_citas_activas_fecha_hora')
 AND EXISTS (SELECT 1 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_roles r ON r.oid = p.proowner
   WHERE p.oid = to_regprocedure('public.read_doctor_clinical_page(uuid,text,text,integer,integer)')
     AND r.rolname = 'cado_clinical_reader' AND NOT r.rolbypassrls AND NOT r.rolcanlogin)
$$;
REVOKE ALL ON FUNCTION public.cado_readiness() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cado_readiness() TO service_role;

NOTIFY pgrst, 'reload schema';
COMMIT;
