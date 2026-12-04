import "server-only";
import { randomUUID } from "node:crypto";
import { getServerDatabase } from "./server-db";
import {
  createGoogleAppointmentEvent,
  cancelGoogleAppointmentEvent,
  rescheduleGoogleAppointmentEvent,
  googleEventId,
} from "./google-calendar";

// Durable pending state + lease: a failed/terminated request can be retried safely.
export const MAX_SYNC_ATTEMPTS = 12;
export type SyncOutcome = { status: "synced" | "pending" | "skipped" | "exhausted" };

function retryBackoffMs(attempts: number): number {
  const minutes = Math.min(60, Math.pow(2, Math.max(0, attempts - 1)));
  return minutes * 60_000;
}

export async function synchronizeAppointment(id: string): Promise<SyncOutcome> {
  const db = getServerDatabase();
  const lease = randomUUID();
  const now = new Date();
  const { data: row, error } = await db
    .from("orientaciones_citas")
    .update({
      sync_lease_id: lease,
      sync_lock_until: new Date(now.getTime() + 300_000).toISOString(),
    })
    .eq("id", id)
    .eq("estado_sync", "Pendiente_Reintento")
    .or("sync_lock_until.is.null,sync_lock_until.lt." + now.toISOString())
    .select("*")
    .maybeSingle();
  if (error) throw error;
  if (!row) return { status: "skipped" };
  let keepBackoffUntil: string | null = null;
  try {
    let result: {
      ok?: boolean;
      eventId?: string | null;
      meetLink?: string;
      status?: string;
    };
    let providerThrew = false;
    try {
      if (row.estado_atencion === "Cancelada")
        result = await cancelGoogleAppointmentEvent({
          eventId: row.calendar_event_id || googleEventId(row.codigo),
          doctorId: row.doctor_id,
        });
      else if (row.estado_atencion !== "Programada") result = { ok: true };
      else if (row.calendar_event_id && row.meet_link)
        result = await rescheduleGoogleAppointmentEvent({
          eventId: row.calendar_event_id,
          doctorId: row.doctor_id,
          nuevaFecha: row.fecha,
          nuevaHora: row.hora,
        });
      else
        result = await createGoogleAppointmentEvent({
          codigo: row.codigo,
          fecha: row.fecha,
          hora: row.hora,
          patientName: row.nombre_paciente,
          patientEmail: row.email_paciente,
          patientPhone: row.telefono_paciente,
          doctorId: row.doctor_id,
          comfortProfile: row.preferencias_confort,
          managementToken: row.token_gestion,
        });
    } catch {
      // Keep durable retry state even when a provider throws before returning.
      // Never copy the exception: provider errors may contain credentials or PII.
      providerThrew = true;
      result = { ok: false };
    }
    const success = Boolean(result.ok &&
      (!("status" in result) || result.status === "Sincronizado") &&
      (row.estado_atencion !== "Programada" || (result.eventId && result.meetLink)));
    const nextAttempts = (row.intentos_sync || 0) + 1;
    const exhausted = !success && nextAttempts >= MAX_SYNC_ATTEMPTS;
    const nextSyncState = success
      ? "Sincronizado"
      : exhausted
        ? "Error_Permanente"
        : "Pendiente_Reintento";
    if (!success && !exhausted) {
      keepBackoffUntil = new Date(Date.now() + retryBackoffMs(nextAttempts)).toISOString();
    }
    const { data: updated, error: updateError } = await db
      .from("orientaciones_citas")
      .update({
        estado_sync: nextSyncState,
        calendar_event_id: result.eventId || row.calendar_event_id,
        meet_link: result.meetLink || row.meet_link || "",
        intentos_sync: nextAttempts,
      })
      .eq("id", id)
      .eq("sync_lease_id", lease)
      .eq("fecha", row.fecha)
      .eq("hora", row.hora)
      .eq("estado_atencion", row.estado_atencion)
      .select("id")
      .maybeSingle();
    if (updateError) throw updateError;
    if (!updated) {
      keepBackoffUntil = null;
      // Si se creó un evento en Google pero la cita cambió/se canceló mientras estaba en vuelo,
      // asegurar que un nuevo reintento reconcilie (cancele o reprograme) el evento recién creado.
      if (result.ok && result.eventId && row.estado_atencion === "Programada") {
        await db
          .from("orientaciones_citas")
          .update({
            calendar_event_id: result.eventId,
            estado_sync: "Pendiente_Reintento",
            sync_lock_until: null,
          })
          .eq("id", id)
          .eq("estado_sync", "Sincronizado");
      }
      return { status: "skipped" };
    }
    if (!success) {
      try {
        const { error: auditError } = await db.from("logs_auditoria").insert({
          usuario_id: row.doctor_id,
          accion: exhausted ? "REINTENTO_GOOGLE_AGOTADO" : "REINTENTO_GOOGLE_PENDIENTE",
          entidad: "orientaciones_citas",
          entidad_id: row.id,
          detalle: JSON.stringify({
            estado: row.estado_atencion,
            intento: nextAttempts,
            motivo: providerThrew ? "proveedor_no_disponible" : "sincronizacion_no_completada",
          }),
        });
        if (auditError) console.warn("No se pudo registrar la incidencia de sincronización.");
      } catch { console.warn("No se pudo registrar la incidencia de sincronización."); }
    }
    return { status: success ? "synced" : exhausted ? "exhausted" : "pending" };
  } finally {
    await db
      .from("orientaciones_citas")
      .update({ sync_lock_until: keepBackoffUntil, sync_lease_id: null })
      .eq("id", id)
      .eq("sync_lease_id", lease);
  }
}
