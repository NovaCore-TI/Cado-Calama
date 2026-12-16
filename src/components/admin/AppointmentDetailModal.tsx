'use client';

import { useState } from 'react';
import {
  Check,
  Copy,
  Hand,
  Mail,
  MessageCircle,
  PauseCircle,
  Phone,
  Users,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Modal } from '@/components/Modal';
import { TesSummary } from '@/components/TesPreferences';
import type { Appointment, DoctorUser } from '@/context/CadoContext';

export function AppointmentDetailModal({
  appointment: app,
  doctorUser,
  onClose,
}: {
  appointment: Appointment;
  doctorUser: DoctorUser | null;
  onClose: () => void;
}) {
  const q = app.questionnaire;
  const [copiedField, setCopiedField] = useState<'phone' | 'email' | 'meet' | null>(null);

  const copyValue = async (field: 'phone' | 'email' | 'meet', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 1800);
    } catch { /* Clipboard unavailable */ }
  };

  const cleanPhone = app.phone.replace(/[^0-9]/g, '');
  const doctorGreeting = doctorUser?.nombre || 'tu profesional';
  const waHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    `Hola ${app.patientName}, le saluda ${doctorGreeting} de CADO Odontología Calama respecto a su Sesión de Acercamiento Virtual (SAV) del ${app.date} a las ${app.time} hrs.`,
  )}`;

  return (
    <Modal labelledBy="modal-patient-name" onClose={onClose}>
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E2E7E7] bg-white p-5 shadow-2xl sm:p-8 space-y-5">
        {/* Cabecera clínica compacta */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E7E7] pb-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#F8EFF6] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#8A3D7D]">
                Cita #{app.id}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  app.status === 'Programada'
                    ? 'bg-emerald-100 text-emerald-800'
                    : app.status === 'Realizada'
                    ? 'bg-[#F8EFF6] text-[#8A3D7D]'
                    : 'bg-[#F6F8F8] text-[#5C4E57]'
                }`}
              >
                {app.status}
              </span>
            </div>
            <h2
              id="modal-patient-name"
              className="font-title text-2xl font-semibold text-[#513D49] sm:text-3xl"
            >
              {app.patientName}
            </h2>
            <p className="text-xs text-[#5C4E57]">
              Fecha: <strong className="text-[#513D49]">{app.date}</strong> · <strong className="text-[#513D49]">{app.time} hrs</strong> · Derivación: <strong className="text-[#513D49]">{app.derivationStatus ?? 'Sin derivación'}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha"
            className="rounded-xl border border-[#E2E7E7] p-2 text-[#5C4E57] hover:border-[#A14B92] hover:bg-[#F8EFF6] hover:text-[#513D49]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Barra de acción inmediata para entrar a la sesión */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-3">
          {app.meetLink && app.status === 'Programada' && (
            <a
              href={app.meetLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-cado-primary inline-flex min-h-9 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <Video className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Abrir Google Meet</span>
            </a>
          )}
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            <MessageCircle className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>
          <a
            href={`tel:${app.phone}`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#E2E7E7] bg-white px-3.5 py-2 text-xs font-semibold text-[#513D49] hover:border-[#A14B92]"
          >
            <Phone className="h-3.5 w-3.5 text-[#A14B92]" aria-hidden="true" />
            <span>{app.phone}</span>
          </a>
          {app.meetLink && (
            <button
              type="button"
              onClick={() => void copyValue('meet', app.meetLink || '')}
              className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#E2E7E7] bg-white px-3 py-2 text-xs font-semibold text-[#5C4E57] hover:border-[#A14B92] hover:text-[#513D49]"
            >
              {copiedField === 'meet' ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedField === 'meet' ? 'Enlace copiado' : 'Copiar Meet'}</span>
            </button>
          )}
        </div>

        {/* Contacto rápido con copia */}
        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E2E7E7] bg-white px-4 py-3">
            <div className="min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#766C75]">Correo</span>
              <a href={`mailto:${app.email}`} className="block truncate font-semibold text-[#513D49] hover:text-[#8A3D7D] hover:underline">
                {app.email}
              </a>
            </div>
            <button
              type="button"
              onClick={() => void copyValue('email', app.email)}
              aria-label="Copiar correo"
              className="shrink-0 rounded-lg border border-[#E2E7E7] p-1.5 text-[#5C4E57] hover:bg-[#F6F8F8]"
            >
              {copiedField === 'email' ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Mail className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E2E7E7] bg-white px-4 py-3">
            <div className="min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#766C75]">Teléfono</span>
              <span className="block truncate font-semibold text-[#513D49]">{app.phone}</span>
            </div>
            <button
              type="button"
              onClick={() => void copyValue('phone', app.phone)}
              aria-label="Copiar teléfono"
              className="shrink-0 rounded-lg border border-[#E2E7E7] p-1.5 text-[#5C4E57] hover:bg-[#F6F8F8]"
            >
              {copiedField === 'phone' ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* 1. Preferencias de confort (prioridad en consulta) */}
        <div className="space-y-3 rounded-2xl border border-[#E2E7E7] bg-white p-5">
          <h3 className="font-title text-xl font-semibold text-[#513D49]">
            Preferencias de confort (TES)
          </h3>
          {app.comfortProfile.tes ? (
            <TesSummary answers={app.comfortProfile.tes} />
          ) : (
            <>
              <div className="grid gap-2 text-xs text-[#513D49] sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  {app.comfortProfile.soundPreference === 'silencio' ? (
                    <VolumeX className="h-4 w-4 text-[#A14B92]" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-[#A14B92]" />
                  )}
                  <span>
                    Ambiente:{' '}
                    <strong>
                      {app.comfortProfile.soundPreference === 'silencio'
                        ? 'Silencio total'
                        : 'Música suave'}
                    </strong>
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <PauseCircle className="h-4 w-4 text-[#A14B92]" />
                  <span>
                    Pausas mandibulares:{' '}
                    <strong>{app.comfortProfile.jawBreaks ? 'Sí, cada 5-7 min' : 'A demanda'}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Hand className="h-4 w-4 text-[#A14B92]" />
                  <span>
                    Señal de mano (Stop):{' '}
                    <strong>{app.comfortProfile.handSignalPledge ? 'Pactada' : 'No'}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#A14B92]" />
                  <span>
                    Acompañante:{' '}
                    <strong>{app.comfortProfile.companionAllowed ? 'Sí asistirá' : 'Solo'}</strong>
                  </span>
                </div>
              </div>

              {app.comfortProfile.notes && (
                <div className="mt-2 border-t border-[#E2E7E7] pt-2 text-xs text-[#513D49]">
                  <strong>Nota del paciente:</strong> «{app.comfortProfile.notes}»
                </div>
              )}
            </>
          )}
        </div>

        {/* 2. Cuestionario previo de sensibilidad */}
        <div className="space-y-3 rounded-2xl border border-[#A14B92]/25 bg-[#F8EFF6] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-title text-xl font-semibold text-[#513D49]">
              Cuestionario Previo de Sensibilidad
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                q ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {q ? '✓ Completado por paciente' : 'Omitido'}
            </span>
          </div>
          {q ? (
            <div className="space-y-2 text-xs leading-5 text-[#513D49]">
              <p><strong>Motivo de consulta:</strong> {q.reason}</p>
              <p><strong>Nivel de ansiedad / temor:</strong> {q.feeling}</p>
              <p><strong>Experiencias anteriores:</strong> {q.previousExperience}</p>
              <p><strong>Sensibilidad reportada:</strong> {q.painSensitivity}</p>
              <p><strong>Estilo de comunicación preferido:</strong> {q.communicationPreference}</p>
              <p className="pt-1 text-[11px] font-semibold text-emerald-800">
                ✓ Consentimiento Ley N° 19.628 / 20.584 aceptado
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#5C4E57]">
              El paciente optó por omitir el cuestionario previo (Atención con protocolo estándar).
            </p>
          )}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="btn-cado-secondary rounded-xl px-5 py-2 text-xs font-semibold"
          >
            Cerrar ficha
          </button>
        </div>
      </div>
    </Modal>
  );
}
