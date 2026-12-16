"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { DentalinkLink } from "@/components/DentalinkLink";
import { RescheduleCalendar, appointmentDateLabel } from "@/components/RescheduleCalendar";
import { useLiveUpdates } from '@/hooks/useLiveUpdates';
interface Appointment {
  codigo: string;
  nombre_paciente: string;
  fecha: string;
  hora: string;
  estado_atencion: string;
  estado_derivacion?: string;
  meet_link: string;
}
interface Slot {
  fecha: string;
  hora: string;
  slotKey: string;
}
export default function ManageAppointment() {
  const [token, setToken] = useState("");
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selection, setSelection] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [cancelConfirm, setCancelConfirm] = useState(false);
  const [showSlots, setShowSlots] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const changeRunning = useRef(false);
  const revision = useRef(0);
  const slotRevision = useRef(0);
  const linkToken = useRef("");
  const validToken = /^[a-f0-9]{32,64}$/.test(token);
  useLiveUpdates({ resources: ['availability'], enabled: Boolean(appointment) && validToken, pollMs: 15_000, skipInitialConnect: true }, async () => {
    if (busy || changeRunning.current) return;
    const request = ++revision.current;
    const response = await fetch('/api/orientaciones', { headers: { 'x-management-token': token }, cache: 'no-store' });
    const result = await response.json();
    if (request !== revision.current || linkToken.current !== token) return;
    if (!response.ok) {
      if (response.status === 401 || response.status === 404) {
        setAppointment(null);
        setError("El enlace es inválido o ya no está disponible. Contacta a CADO para obtener ayuda.");
      }
      return;
    }
    setAppointment(result.data);
    if (showSlots) await loadSlots(true);
  });
  useEffect(() => {
    const readLink = () => {
      linkToken.current = new URLSearchParams(window.location.hash.slice(1)).get("token") || "";
      setToken(linkToken.current);
    };
    readLink();
    window.addEventListener("hashchange", readLink);
    return () => window.removeEventListener("hashchange", readLink);
  }, []);
  useEffect(() => {
    setAppointment(null);
    setShowSlots(false);
    setCancelConfirm(false);
    setSlotsLoading(false);
    setSelection("");
    setMessage("");
    setError("");
    setBusy(validToken);
    if (!validToken) return;
    let active = true;
    void fetch("/api/orientaciones", {
      headers: { "x-management-token": token },
      cache: "no-store",
    })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw Error(j.error);
        if (active) setAppointment(j.data);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
      revision.current++;
      slotRevision.current++;
    };
  }, [token, validToken]);
  async function loadSlots(preserveSelection = false) {
    const request = ++slotRevision.current;
    setError("");
    setShowSlots(true);
    setCancelConfirm(false);
    setSlotsLoading(true);
    try {
      const r = await fetch("/api/bloques", {
        headers: { "x-management-token": token },
        cache: "no-store",
      });
      const j = await r.json();
      if (!r.ok) throw Error(j.error);
      if (request !== slotRevision.current) return;
      if (!Array.isArray(j.slots)) throw Error('No se pudo comprobar la disponibilidad.');
      setSlots(j.slots);
      setShowSlots(true);
      setSelection(previous => preserveSelection && j.slots.some((slot: Slot) => slot.slotKey === previous) ? previous : '');
    } catch (e) {
      if (request !== slotRevision.current) return;
      setSlots([]);
      setSelection('');
      setError(
        e instanceof Error ? e.message : "No se pudo cargar la disponibilidad.",
      );
    } finally {
      if (request === slotRevision.current) setSlotsLoading(false);
    }
  }
  async function change(action: "cancelar" | "reprogramar") {
    if (!appointment || busy || changeRunning.current) return;
    if (action === 'reprogramar' && !slots.some(slot => slot.slotKey === selection)) {
      setError('Selecciona un horario disponible antes de confirmar.');
      return;
    }
    changeRunning.current = true;
    revision.current++;
    slotRevision.current++;
    setSlotsLoading(false);
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const [nuevaFecha, nuevaHora] = selection.split("|");
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12_000);
      let r: Response;
      try {
        r = await fetch("/api/orientaciones", {
          method: "PATCH",
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json",
            "x-management-token": token,
          },
          body: JSON.stringify({
            codigo: appointment.codigo,
            action,
            nuevaFecha: action === "reprogramar" ? nuevaFecha : undefined,
            nuevaHora: action === "reprogramar" ? nuevaHora : undefined,
          }),
        });
      } finally {
        clearTimeout(timeout);
      }
      const j = await r.json();
      if (linkToken.current !== token) return;
      if (!r.ok) {
        if (r.status === 409 && action === 'reprogramar') await loadSlots(true);
        throw Error(j.error || 'No se pudo guardar el cambio.');
      }
      setAppointment(j.data);
      setCancelConfirm(false);
      setSlots([]);
      setShowSlots(false);
      setSelection('');
      setMessage(
        action === "cancelar"
          ? "Tu orientación fue cancelada."
          : "Tu orientación fue reprogramada.",
      );
    } catch (e) {
      if (linkToken.current !== token) return;
      setError(
        e instanceof Error ? e.message : "No se pudo guardar el cambio.",
      );
    } finally {
      changeRunning.current = false;
      if (linkToken.current === token) setBusy(false);
    }
  }
  async function download() {
    setError("");
    try {
      const r = await fetch("/api/orientaciones/calendar", {
        headers: { "x-management-token": token },
      });
      if (!r.ok) throw Error("No se pudo descargar el calendario.");
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = "CADO_Orientacion.ics";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error de descarga.");
    }
  }
  return (
    <div className="cado-dental-canvas text-[#513D49]">
      <section className="relative overflow-hidden border-b border-[#E2E7E7] bg-[#F6F8F8] px-6 py-12 sm:px-8 sm:py-16">
        <div
          className="cado-aura pointer-events-none absolute -right-24 -top-20 h-72 w-72 rounded-full bg-[#A14B92]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-4xl space-y-3">
          <p className="cado-hero-stagger-1 section-eyebrow">Autogestión de tu SAV</p>
          <h1 className="cado-hero-stagger-2 font-title text-4xl font-semibold sm:text-5xl">Gestionar mi orientación</h1>
          <p className="cado-hero-stagger-3 max-w-2xl text-sm leading-7 text-[#5C4E57] sm:text-base">
            Usa el enlace privado que recibiste al confirmar tu reserva. El código
            de cita por sí solo no permite consultar ni modificar tus datos.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl space-y-6 px-6 py-10 sm:px-8 sm:py-14">
      {!validToken && (
        <div className="material-card-tonal rounded-3xl p-6 text-sm leading-7" role={token ? "alert" : undefined}>
          {token && <p className="font-semibold text-[#513D49]">El enlace privado está incompleto o no es válido.</p>}
          <p className="text-[#5C4E57]">Abre el enlace completo que recibiste con tu reserva. Si lo perdiste, <Link className="font-semibold text-[#8A3D7D] underline underline-offset-4" href="/contacto">contacta a CADO</Link>.</p>
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="cado-flow-enter rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          {message}
        </p>
      )}
      {busy && <p role="status" className="text-sm font-medium text-[#8A3D7D]">Procesando…</p>}
      {appointment && (
        <div className="material-card min-w-0 space-y-5 rounded-[2rem] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-title text-3xl font-semibold">{appointment.nombre_paciente}</h2>
            <span className="rounded-full bg-[#F8EFF6] px-3 py-1 text-xs font-semibold text-[#8A3D7D]">
              {appointment.estado_atencion}
            </span>
          </div>
          <div className="rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-5 text-sm">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#8A3D7D]">Tu horario actual</p>
            <p className="mt-2 font-semibold capitalize text-[#513D49]">{appointmentDateLabel(appointment.fecha)}</p>
            <p className="mt-1 text-[#5C4E57]">{appointment.hora.slice(0, 5)} hrs · Hora de Chile · {appointment.estado_atencion}</p>
          </div>
          {(appointment.estado_derivacion === "Derivada a Dentalink" || appointment.estado_atencion === "Derivada a Dentalink") && <DentalinkLink />}
          {appointment.estado_atencion === "Programada" && (
            <>
              {appointment.meet_link && (
                <a
                  href={appointment.meet_link}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-cado-primary material-button text-sm font-semibold"
                >
                  Abrir Google Meet
                </a>
              )}
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => void download()}
                  className="btn-cado-secondary material-button text-sm font-semibold"
                >
                  Descargar calendario
                </button>
                <button
                  disabled={busy || slotsLoading}
                  onClick={() => void loadSlots()}
                  className="btn-cado-secondary material-button text-sm font-semibold"
                >
                  Elegir otra fecha
                </button>
                <button
                  disabled={busy}
                  onClick={() => { slotRevision.current++; setSlotsLoading(false); setShowSlots(false); setCancelConfirm(true); }}
                  className="material-button border border-red-200 bg-white text-sm font-semibold text-[#9F2135] hover:bg-red-50"
                >
                  Cancelar orientación
                </button>
              </div>
              {showSlots && (
                <div className="cado-flow-enter space-y-4 rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-5">
                  <RescheduleCalendar slots={slots} value={selection} onChange={setSelection}
                    disabled={busy} loading={slotsLoading} onRefresh={() => void loadSlots()} />
                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <button
                    disabled={busy || slotsLoading || !selection || !slots.some(slot => slot.slotKey === selection)}
                    onClick={() => void change("reprogramar")}
                    className="btn-cado-primary material-button text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Confirmar reprogramación
                  </button>
                  <button type="button" disabled={busy} onClick={() => {
                    slotRevision.current++; setSlotsLoading(false); setShowSlots(false); setSelection(''); setError('');
                  }} className="btn-cado-secondary material-button text-sm font-semibold">Conservar horario actual</button>
                  </div>
                </div>
              )}
              {cancelConfirm && (
                <div className="cado-flow-enter space-y-4 rounded-2xl border border-[#9F2135]/30 bg-[#FFF5F6] p-5">
                  <p className="text-sm font-semibold text-[#6E1221]">¿Confirmas que deseas cancelar tu orientación?</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      disabled={busy}
                      onClick={() => void change("cancelar")}
                      className="material-button bg-[#9F2135] text-sm font-semibold text-white hover:bg-[#821829]"
                    >
                      Sí, cancelar
                    </button>
                    <button
                      onClick={() => { setCancelConfirm(false); setError(''); }}
                      className="btn-cado-secondary material-button text-sm font-semibold"
                    >
                      Conservar mi reserva
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
      <Link href="/" className="cado-link-sweep text-sm">
        ← Volver al inicio
      </Link>
    </section>
    </div>
  );
}
