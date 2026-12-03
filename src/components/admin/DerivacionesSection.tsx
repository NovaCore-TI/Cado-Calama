'use client';

import { ArrowRight } from 'lucide-react';
import { DentalinkLink } from '@/components/DentalinkLink';
import { CLINIC } from '@/lib/clinic';
import type { Appointment } from '@/context/CadoContext';

export function DerivacionesSection({
  derived,
  clinicalUnavailable,
}: {
  derived: Appointment[];
  clinicalUnavailable: boolean;
}) {
  return (
    <section className="material-card-tonal rounded-3xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-title text-2xl font-semibold text-[#513D49]">
            Seguimiento hacia consulta presencial
          </h2>
          <p className="mt-1 text-xs text-[#766C75]">
            Pacientes orientados virtualmente que cuentan con derivación hacia la agenda Dentalink o presencial en {CLINIC.address}.
          </p>
        </div>
        <DentalinkLink />
      </div>

      {derived.length === 0 ? (
        <div className="rounded-2xl bg-[#F6F8F8] p-10 text-center space-y-2">
          <ArrowRight className="mx-auto h-8 w-8 text-[#B3BFBF]" />
          <p className="text-sm font-semibold text-[#513D49]">
            {clinicalUnavailable ? 'Historial no disponible' : 'Aún no hay derivaciones marcadas'}
          </p>
          <p className="text-xs text-[#766C75]">
            {clinicalUnavailable
              ? 'Espera la carga o vuelve a intentarlo.'
              : 'Puedes derivar pacientes desde la sección de Orientaciones al finalizar la sesión virtual.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {derived.map((app) => (
            <div
              key={app.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E7E7] bg-white p-4"
            >
              <div>
                <strong className="block text-sm font-semibold text-[#513D49]">
                  {app.patientName}
                </strong>
                <p className="text-xs text-[#766C75]">
                  Cita {app.id} · Sesión {app.date} {app.time} hrs · {app.phone}
                </p>
              </div>
              <span className="inline-flex rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-[#A14B92]">
                ✓ Derivada a Dentalink
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
