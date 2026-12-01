'use client';

import {
  Hand,
  MessageCircle,
  PauseCircle,
  Users,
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
  return (
    <Modal labelledBy="modal-patient-name" onClose={onClose}>
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] bg-white p-6 shadow-2xl sm:p-9 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E7E7] pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#A14B92]">
              Ficha Previa · Cita #{app.id}
            </span>
            <h2
              id="modal-patient-name"
              className="mt-1 font-title text-3xl font-semibold text-[#513D49]"
            >
              {app.patientName}
            </h2>
            <p className="text-xs text-[#766C75]">
              Fecha: <strong>{app.date}</strong> a las <strong>{app.time} hrs</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha"
            className="rounded-xl border border-[#B3BFBF] p-2 text-[#766C75] hover:bg-[#F6F8F8] hover:text-[#513D49]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <div className="rounded-2xl bg-[#F6F8F8] p-4 space-y-1">
            <span className="font-semibold text-[#513D49]">Datos de contacto:</span>
            <p className="text-[#665D66]">Correo: {app.email}</p>
            <p className="text-[#665D66]">Teléfono: {app.phone}</p>
          </div>

          <div className="rounded-2xl bg-[#F6F8F8] p-4 space-y-1">
            <span className="font-semibold text-[#513D49]">Estado y seguimiento:</span>
            <p className="text-[#665D66]">Orientación: {app.status}</p>
            <p className="text-[#665D66]">
              Derivación: {app.derivationStatus ?? 'Sin derivación'}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E7E7] bg-white p-5 space-y-3">
          <h3 className="font-title text-xl font-semibold text-[#513D49]">
            Preferencias de atención
          </h3>
          {app.comfortProfile.tes ? (
            <TesSummary answers={app.comfortProfile.tes} />
          ) : (
            <>
              <div className="grid gap-2 sm:grid-cols-2 text-xs text-[#513D49]">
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

        <div className="rounded-2xl border border-[#A14B92]/30 bg-[#F8EFF6] p-5 space-y-3">
          <div className="flex items-center justify-between">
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
            <div className="space-y-2 text-xs text-[#513D49]">
              <p><strong>Motivo de consulta:</strong> {q.reason}</p>
              <p><strong>Nivel de ansiedad / temor:</strong> {q.feeling}</p>
              <p><strong>Experiencias anteriores:</strong> {q.previousExperience}</p>
              <p><strong>Sensibilidad reportada:</strong> {q.painSensitivity}</p>
              <p><strong>Estilo de comunicación preferido:</strong> {q.communicationPreference}</p>
              <p className="text-[11px] font-semibold text-emerald-800 pt-1">
                ✓ Consentimiento Ley N° 19.628 / 20.584 aceptado
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#766C75]">
              El paciente optó por omitir el cuestionario previo (Atención con protocolo estándar).
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <a
            href={`https://wa.me/${app.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
              `Hola ${app.patientName}, le saluda ${doctorUser?.nombre || 'tu profesional'} de CADO Odontología Calama respecto a su orientación telemática del día ${app.date}.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            <MessageCircle className="h-4 w-4 text-emerald-600" />
            <span>Contactar por WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="btn-cado-secondary rounded-xl px-5 py-2.5 text-xs font-semibold"
          >
            Cerrar ficha
          </button>
        </div>
      </div>
    </Modal>
  );
}
