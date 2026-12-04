'use client';

import { useState } from 'react';
import { CalendarDays, FileText, Loader2, ShieldCheck, Video } from 'lucide-react';
import type { DoctorUser, SupabaseStatus } from '@/context/CadoContext';

export interface GoogleDoctorStatus {
  id: string;
  nombre: string;
  email: string;
  rol?: string;
  google_conectado: boolean;
  google_email?: string | null;
}

export function IntegracionesSection({
  supabaseStatus,
  online,
  doctorUser,
  googleDoctor,
  onNotify,
  onDisconnect,
}: {
  supabaseStatus: SupabaseStatus;
  online: boolean;
  doctorUser: DoctorUser | null;
  googleDoctor: GoogleDoctorStatus | null;
  onNotify: (notice: { type: 'success' | 'error'; message: string }) => void;
  onDisconnect: (doctorId: string) => void;
}) {
  const [syncing, setSyncing] = useState(false);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-3">
        <article className="material-card-tonal rounded-3xl p-6 space-y-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#A14B92]/10 text-[#A14B92]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="font-title text-2xl font-semibold text-[#513D49]">
            Supabase PostgreSQL
          </h2>
          <p className="text-xs leading-relaxed text-[#665D66]">
            {supabaseStatus.message}
          </p>
          <div className="pt-2">
            <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
              {online ? `Activo · ${supabaseStatus.latencyMs}ms` : 'Sin conexión'}
            </span>
          </div>
        </article>

        <article className="material-card-tonal rounded-3xl p-6 space-y-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#A14B92]/10 text-[#A14B92]">
            <Video className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="font-title text-2xl font-semibold text-[#513D49]">
            Google Meet & Calendar
          </h2>
          <button
            type="button"
            disabled={syncing}
            className="btn-cado-secondary inline-flex items-center gap-2 rounded-xl p-3 text-xs disabled:opacity-60"
            onClick={async () => {
              if (syncing) return;
              setSyncing(true);
              try {
                const response = await fetch('/api/internal/calendar-sync', { method: 'POST' });
                const result = await response.json().catch(() => ({}));
                if (typeof result.synced === 'number') {
                  onNotify({
                    type: result.failed || !response.ok ? 'error' : 'success',
                    message: `Sincronizadas: ${result.synced}. Pendientes: ${result.pending ?? 0}. Omitidas: ${result.skipped ?? 0}. Fallidas: ${result.failed ?? 0}.`,
                  });
                  return;
                }
                if (!response.ok) throw Error(result.error);
              } catch {
                onNotify({ type: 'error', message: 'No se pudieron reintentar las sincronizaciones.' });
              } finally {
                setSyncing(false);
              }
            }}
          >
            {syncing && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            {syncing ? 'Sincronizando…' : 'Reintentar sincronización pendiente'}
          </button>
          <p className="text-xs leading-relaxed text-[#665D66]">
            Generación de enlaces seguros para videollamada vespertina de 15 minutos en cada reserva.
          </p>
          <div className="pt-2">
            <span className="inline-flex rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-[#A14B92]">
              {googleDoctor?.google_conectado ? 'Cuenta vinculada' : 'Pendiente de vinculación'}
            </span>
          </div>
        </article>

        <article className="material-card-tonal rounded-3xl p-6 space-y-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#A14B92]/10 text-[#A14B92]">
            <FileText className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="font-title text-2xl font-semibold text-[#513D49]">
            APIs Next.js 16
          </h2>
          <p className="text-xs leading-relaxed text-[#665D66]">
            Rutas activas: /api/orientaciones, /api/bloques, /api/confort, /api/cuestionario, /api/faq, /api/blog, /api/recursos, /api/testimonios, /api/urgencias, /api/health.
          </p>
          <div className="pt-2">
            <span className="inline-flex rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
              APIs operativas y auditadas
            </span>
          </div>
        </article>
      </div>

      <section className="rounded-[1.7rem] border border-[#E2E7E7] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E7E7] pb-5">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A14B92]">
              Integración Externa (RF-13)
            </span>
            <h2 className="mt-1 font-title text-2xl font-semibold sm:text-3xl text-[#513D49]">
              Conexión Google Calendar & Meet
            </h2>
            <p className="mt-2 max-w-3xl text-xs leading-6 text-[#665D66]">
              Vincula una cuenta de Google para sincronización de teleorientaciones. Al confirmarse una reserva telemática, se creará un evento automático en la agenda y se generará una sala de Google Meet oficial.
            </p>
          </div>
        </div>

        <div className="mt-6">
          <div className="max-w-xl rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#A14B92] shadow-sm">
                  <Video className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-semibold text-[#513D49]">
                    {doctorUser?.nombre || googleDoctor?.nombre || 'Profesional CADO'}
                  </h3>
                  <p className="text-xs text-[#766C75]">
                    {doctorUser?.rol || googleDoctor?.rol || 'Profesional CADO'}
                  </p>
                </div>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                  googleDoctor?.google_conectado
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-white text-[#766C75] border-[#E2E7E7]'
                }`}
              >
                {googleDoctor?.google_conectado ? '● Conectado a Google' : '○ No conectado'}
              </span>
            </div>

            {googleDoctor?.google_email && (
              <div className="mt-4 rounded-xl bg-emerald-50/70 border border-emerald-100 p-3 text-xs text-emerald-900">
                Cuenta vinculada: <strong>{googleDoctor.google_email}</strong>
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-3 border-t border-[#E2E7E7] pt-4">
              {googleDoctor?.google_conectado ? (
                <>
                  <a
                    href="/api/auth/google"
                    className="btn-cado-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
                  >
                    <CalendarDays className="h-4 w-4" />
                    <span>Re-conectar cuenta</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => onDisconnect(googleDoctor.id)}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    Desvincular
                  </button>
                </>
              ) : (
                <a
                  href="/api/auth/google"
                  className="btn-cado-primary inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-semibold"
                >
                  <CalendarDays className="h-4 w-4" />
                  <span>Vincular cuenta de Google Calendar</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
