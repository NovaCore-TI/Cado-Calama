'use client';

import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { DentalinkLink } from '@/components/DentalinkLink';
import { CLINIC } from '@/lib/clinic';
import type { Appointment } from '@/context/CadoContext';
import { matchesSearchTerms } from '@/lib/text-search';
import { usePagedList } from '@/hooks/usePagedList';
import { ListPagerFooter, ListSearch } from './ListPager';

const PAGE_SIZE = 10;

/** Fecha con la que se ordena: cuándo se derivó; si no está registrada, la fecha de la sesión. */
function derivationKey(app: Appointment) {
  return app.dentalinkAudit?.derivedAt || `${app.date}T${app.time}`;
}

/** Las derivaciones más recientes primero. */
export function sortDerivationsNewestFirst(derived: readonly Appointment[]) {
  return [...derived].sort((a, b) => derivationKey(b).localeCompare(derivationKey(a)));
}

const derivedAtLabel = (iso: string) =>
  new Date(iso).toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Santiago' });

export function DerivacionesSection({
  derived,
  clinicalUnavailable,
}: {
  derived: Appointment[];
  clinicalUnavailable: boolean;
}) {
  const [query, setQuery] = useState('');
  const filtered = sortDerivationsNewestFirst(derived).filter((app) =>
    matchesSearchTerms([app.patientName, app.id, app.phone, app.email], query));
  const pager = usePagedList(filtered, PAGE_SIZE);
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
          <ListSearch value={query} onChange={(value) => { setQuery(value); pager.reset(); }}
            label="Buscar derivaciones por nombre, código o teléfono" placeholder="Buscar por nombre, código o teléfono…" />
          <p className="text-[11px] text-[#766C75]">De la derivación más reciente a la más antigua.</p>
          {filtered.length === 0 && <p className="rounded-2xl bg-white p-6 text-center text-xs text-[#766C75]">No hay derivaciones que coincidan con la búsqueda.</p>}
          {pager.visible.map((app) => (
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
                {app.dentalinkAudit?.derivedAt && (
                  <p className="text-[11px] text-[#766C75]">Derivada el {derivedAtLabel(app.dentalinkAudit.derivedAt)}</p>
                )}
              </div>
              <span className="inline-flex rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-[#A14B92]">
                ✓ Derivada a Dentalink
              </span>
            </div>
          ))}
          <ListPagerFooter shown={pager.visible.length} total={pager.total} remaining={pager.remaining}
            pageSize={pager.pageSize} onMore={pager.showMore} noun="derivaciones" />
        </div>
      )}
    </section>
  );
}
