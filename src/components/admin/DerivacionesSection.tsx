'use client';

import { useState } from 'react';
import { ArrowRight, MessageCircle, Phone } from 'lucide-react';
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
    <section className="rounded-3xl border border-[#E2E7E7] bg-white p-6 shadow-sm sm:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E7E7] pb-5">
        <div>
          <h2 className="font-title text-2xl font-semibold text-[#513D49]">
            Seguimiento hacia consulta presencial
          </h2>
          <p className="mt-1 text-xs text-[#5C4E57]">
            Pacientes orientados virtualmente que cuentan con derivación hacia la agenda Dentalink o presencial en {CLINIC.address}.
          </p>
        </div>
        <DentalinkLink compact />
      </div>

      {derived.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-10 text-center space-y-2">
          <ArrowRight className="mx-auto h-8 w-8 text-[#B3BFBF]" />
          <p className="text-sm font-semibold text-[#513D49]">
            {clinicalUnavailable ? 'Historial no disponible' : 'Aún no hay derivaciones marcadas'}
          </p>
          <p className="text-xs text-[#5C4E57]">
            {clinicalUnavailable
              ? 'Espera la carga o vuelve a intentarlo.'
              : 'Puedes derivar pacientes desde la sección de Orientaciones al finalizar la sesión virtual.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <ListSearch value={query} onChange={(value) => { setQuery(value); pager.reset(); }}
            label="Buscar derivaciones por nombre, código o teléfono" placeholder="Buscar por nombre, código o teléfono…" />
          <p className="text-[11px] text-[#5C4E57]">De la derivación más reciente a la más antigua.</p>
          {filtered.length === 0 && <p className="rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-6 text-center text-xs text-[#5C4E57]">No hay derivaciones que coincidan con la búsqueda.</p>}
          {pager.visible.map((app) => {
            const cleanPhone = app.phone.replace(/[^0-9]/g, '');
            const waHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
              `Hola ${app.patientName}, te escribimos desde CADO Odontología Calama para acompañarte en la coordinación de tu consulta presencial.`,
            )}`;
            return (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8]/60 p-4 transition-colors hover:border-[#A14B92]/40 hover:bg-white"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm font-semibold text-[#513D49]">
                      {app.patientName}
                    </strong>
                    <span className="inline-flex rounded-full bg-[#F8EFF6] px-2.5 py-0.5 text-[11px] font-bold text-[#8A3D7D]">
                      ✓ Derivada a Dentalink
                    </span>
                  </div>
                  <p className="text-xs text-[#5C4E57]">
                    Cita {app.id} · Sesión {app.date} {app.time} hrs · {app.phone}
                  </p>
                  {app.dentalinkAudit?.derivedAt && (
                    <p className="text-[11px] text-[#766C75]">Derivada el {derivedAtLabel(app.dentalinkAudit.derivedAt)}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`tel:${app.phone}`}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#E2E7E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#513D49] hover:border-[#A14B92]"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#A14B92]" aria-hidden="true" />
                    <span>Llamar</span>
                  </a>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    <span>Seguimiento WhatsApp</span>
                  </a>
                </div>
              </div>
            );
          })}
          <ListPagerFooter shown={pager.visible.length} total={pager.total} remaining={pager.remaining}
            pageSize={pager.pageSize} onMore={pager.showMore} noun="derivaciones" />
        </div>
      )}
    </section>
  );
}
