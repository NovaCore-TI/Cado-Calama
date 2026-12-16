'use client';

import Link from 'next/link';
import { CalendarDays, CheckCircle2, MessageCircle, Video } from 'lucide-react';
import type { Appointment } from '@/context/CadoContext';
import { CLINIC, whatsappUrl } from '@/lib/clinic';
import { appointmentDateLabel } from '@/components/RescheduleCalendar';
import { SavPayment } from '@/components/SavPayment';

export function BookingConfirmation({
  appointment,
  calendarStatus,
  managementSecret,
  googleCalendarHref,
  onDownloadError,
  headingRef,
}: {
  appointment: Appointment;
  calendarStatus: string;
  managementSecret: string;
  googleCalendarHref: string;
  onDownloadError: (message: string) => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <div key="confirmed" className="cado-flow-enter material-card rounded-[2rem] p-7 text-center sm:p-10 space-y-6 max-w-2xl mx-auto">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-100 text-emerald-700 shadow-inner">
        <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
      </div>

      <div className="space-y-2">
        <span className="inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800">
          Código de reserva: {appointment.id}
        </span>
        <h2 ref={headingRef} tabIndex={-1} className="font-title text-3xl font-semibold text-[#513D49] sm:text-4xl">
          {appointment.status === 'Cancelada'
            ? 'Tu SAV fue cancelada'
            : appointment.status === 'Programada'
              ? '¡Tu SAV está reservada!'
              : 'Estado de tu SAV'}
        </h2>
        {appointment.status === 'Programada' && (
          <p className="text-sm text-[#513D49] max-w-md mx-auto">
            {calendarStatus === 'Sincronizado'
              ? 'Tu evento de Google está sincronizado para'
              : 'La reserva está guardada. La videollamada y la notificación están pendientes para'}{' '}
            <strong className="break-all text-[#A14B92]">{appointment.email}</strong>.
          </p>
        )}
      </div>

      <p className="text-sm font-semibold">Estado de la sesión: {appointment.status}</p>
      <div className="rounded-2xl border border-[#E2E7E7] bg-[#F8EFF6] p-5 text-left space-y-3">
        <div className="flex items-center justify-between text-xs border-b border-[#E2E7E7] pb-2">
          <span className="font-semibold text-[#513D49]">Fecha y hora:</span>
          <span className="font-bold capitalize text-[#A14B92]">
            {appointmentDateLabel(appointment.date)} · {appointment.time} hrs
          </span>
        </div>
        <div className="flex items-center justify-between text-xs border-b border-[#E2E7E7] pb-2">
          <span className="font-semibold text-[#513D49]">Paciente:</span>
          <span>{appointment.patientName}</span>
        </div>
        {Object.values(appointment.comfortProfile.tes ?? {}).some(Boolean) && (
          <p className="text-xs font-semibold text-emerald-800">
            Tus preferencias quedaron registradas con la reserva.
          </p>
        )}
      </div>

      {appointment.status === 'Programada' && <SavPayment bookingCode={appointment.id} />}

      {appointment.status === 'Programada' && (
        <div className="grid gap-2.5 sm:grid-cols-2 pt-2">
          <a
            href={googleCalendarHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#B3BFBF] bg-white px-4 py-3 text-xs font-semibold text-[#513D49] hover:border-[#A14B92] hover:bg-[#F6F8F8] transition shadow-sm"
          >
            <CalendarDays className="h-4 w-4 text-[#A14B92]" aria-hidden="true" />
            <span>Añadir a Google Calendar</span>
          </a>
          <button
            type="button"
            onClick={async () => {
              try {
                const response = await fetch('/api/orientaciones/calendar', {
                  headers: { 'x-management-token': managementSecret },
                });
                if (!response.ok) throw Error();
                const url = URL.createObjectURL(await response.blob());
                const link = document.createElement('a');
                link.href = url;
                link.download = 'CADO_Orientacion.ics';
                link.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
              } catch {
                onDownloadError('No se pudo descargar el calendario.');
              }
            }}
            className="btn-cado-secondary rounded-xl px-4 py-3 text-xs font-semibold"
          >
            Descargar calendario .ics
          </button>
        </div>
      )}

      <div className="pt-2 text-xs text-[#766C75]">
        ¿Necesitas reprogramar o anular más adelante?{' '}
        <Link href={`/gestionar#token=${managementSecret}`} className="font-semibold text-[#A14B92] hover:underline">
          Gestionar o reprogramar mi orientación aquí
        </Link>
      </div>

      {appointment.status === 'Programada' && appointment.meetLink && (
        <a
          href={appointment.meetLink}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-cado-primary flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold shadow-md"
        >
          <Video className="h-4 w-4" aria-hidden="true" />
          <span>Abrir enlace de videollamada en Google Meet</span>
        </a>
      )}

      <div className="pt-2">
        <a
          href={whatsappUrl(
            `Hola ${CLINIC.phones[0].name}, acabo de reservar mi Sesión de Acercamiento Virtual (SAV) código ${appointment.id} para el ${appointment.date} a las ${appointment.time} hrs. ¡Muchas gracias!`,
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#8A3D7D] hover:underline"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>Avisar al doctor por WhatsApp sobre esta reserva</span>
        </a>
      </div>

      <div className="pt-4 border-t border-[#E2E7E7]">
        <Link href="/" className="btn-cado-secondary inline-flex rounded-xl px-5 py-2.5 text-xs font-semibold">
          Volver a la página principal
        </Link>
      </div>
    </div>
  );
}
