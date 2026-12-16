import { publicMetadata } from '@/lib/seo';
import { ArrowUpRight, Mail, MapPin, MessageCircle } from 'lucide-react';
import { CLINIC, whatsappUrl } from '@/lib/clinic';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';
import { DentalinkLink } from '@/components/DentalinkLink';
import { SavSteps } from '@/components/SavSteps';
import { BrandRhythmPills } from '@/components/BrandPills';
import { ScrollReveal } from '@/components/ScrollReveal';

export const metadata = publicMetadata({
  path: '/contacto',
  title: 'Contacto y ubicación en Calama',
  description: 'Encuentra CADO en Vivar 1580, Oficina 203, Edificio Espacio Parque, Calama. WhatsApp, evaluación presencial y Sesión de Acercamiento Virtual.',
});

export default function Page() {
  return (
    <div id="cado-contacto" className="cado-dental-canvas text-[#513D49]">
      <ScrollReveal rootId="cado-contacto" />

      {/* Cabecera unificada A+C */}
      <section className="relative overflow-hidden border-b border-[#E2E7E7] bg-[#F6F8F8]/62 px-6 py-14 sm:px-8 sm:py-20">
        <div
          className="cado-aura pointer-events-none absolute -right-24 -top-20 h-80 w-80 rounded-full bg-[#A14B92]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-8">
          <div className="max-w-3xl space-y-5">
            <p className="cado-hero-stagger-1 section-eyebrow">CADO · Calama</p>
            <h1 className="cado-hero-stagger-2 font-title text-4xl font-semibold leading-[1.08] tracking-[-0.015em] sm:text-5xl lg:text-6xl">
              Estamos aquí para{' '}
              <span className="relative inline-block">
                <em className="font-[family-name:var(--font-cormorant)] italic font-semibold text-[#A14B92]">
                  ayudarte
                </em>
                <svg
                  viewBox="0 0 210 14"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1.5 left-0 h-3 w-full text-[#A14B92]/60"
                >
                  <path
                    d="M3 10.5C56 3.5 142 2.5 207 9.5"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    className="cado-brush-draw"
                  />
                </svg>
              </span>
            </h1>
            <p className="cado-hero-stagger-3 max-w-2xl text-sm leading-8 text-[#5C4E57] sm:text-base">
              Coordina tu evaluación presencial, consulta por una urgencia o da el primer paso con una videollamada desde casa con el Dr. Javier Beiza.
            </p>
          </div>
          <BrandRhythmPills className="hidden shrink-0 md:flex" />
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-14 px-6 py-14 sm:px-8 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-2">
          <section data-reveal="scale" data-spotlight className="cado-spotlight-card cado-card-accent material-card flex flex-col justify-between overflow-hidden rounded-[2rem] p-7 sm:p-9">
            <div>
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8EFF6] text-[#A14B92]">
                <MapPin className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-5 font-title text-3xl font-semibold text-[#513D49]">Ubicación y atención</h2>
              <p className="mt-3 text-base font-medium leading-7 text-[#513D49]">{CLINIC.address}.</p>
              <p className="mt-2 text-sm leading-7 text-[#5C4E57]">
                Consultas presenciales coordinadas y urgencias. Escríbenos para revisar disponibilidad.
              </p>
              <div className="mt-5">
                <a
                  href={CLINIC.directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cado-link-sweep text-sm"
                >
                  <span>Cómo llegar en Google Maps</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="mt-7 border-t border-[#E2E7E7] pt-6">
              <DentalinkLink label="Agendar evaluación presencial" primary />
            </div>
          </section>

          <section data-reveal="scale" data-spotlight className="cado-spotlight-card cado-card-accent material-card flex flex-col justify-between overflow-hidden rounded-[2rem] p-7 sm:p-9">
            <div>
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8EFF6] text-[#A14B92]">
                <MessageCircle className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-5 font-title text-3xl font-semibold text-[#513D49]">Contacta por WhatsApp</h2>
              <p className="mt-3 text-sm leading-7 text-[#5C4E57]">
                Elige al profesional con quien quieres coordinar tu atención. El Dr. Javier Beiza es el contacto prioritario de CADO.
              </p>

              <ul className="mt-6 space-y-3">
                {CLINIC.phones.map((phone, index) => (
                  <li key={phone.number}>
                    <a
                      href={whatsappUrl(
                        `Hola ${phone.name}, vi su contacto en la web de CADO Calama y me gustaría coordinar una evaluación.`,
                        phone.number,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`cado-hover-card flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-sm font-semibold transition ${
                        index === 0
                          ? 'border-[#A14B92]/35 bg-[#F8EFF6] text-[#513D49] hover:border-[#A14B92]'
                          : 'border-[#E2E7E7] bg-white text-[#513D49] hover:border-[#A14B92]/40 hover:bg-[#F6F8F8]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <WhatsAppIcon className="h-5 w-5 shrink-0 text-emerald-700" />
                        <span>{phone.name} · {phone.display}</span>
                      </span>
                      {index === 0 && (
                        <span className="rounded-full bg-[#A14B92] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                          Prioritario
                        </span>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 border-t border-[#E2E7E7] pt-5">
              <a
                href={`mailto:${CLINIC.email}`}
                className="cado-link-sweep break-all text-sm"
              >
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{CLINIC.email}</span>
              </a>
            </div>
          </section>
        </div>

        <section data-reveal className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="section-eyebrow">Mapa interactivo</p>
              <h2 className="mt-2 font-title text-3xl font-semibold text-[#513D49]">Cómo llegar a CADO</h2>
            </div>
            <a
              href={CLINIC.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="cado-link-sweep text-xs"
            >
              <span>Ver ficha y reseñas en Google</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
          <div className="rounded-[2.2rem] border border-[#E2E7E7] bg-[#F6F8F8] p-2.5 shadow-sm">
            <iframe
              title="Mapa de ubicación de CADO, Vivar 1580, Calama"
              src={CLINIC.mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-80 w-full rounded-[1.6rem] border border-[#E2E7E7] bg-white"
            />
          </div>
          <p className="text-xs leading-6 text-[#5C4E57]">
            Oficina 203, Edificio Espacio Parque, pleno centro de Calama.
          </p>
        </section>

        <div
          data-reveal
          className="cado-purple-band overflow-hidden rounded-[2.2rem] p-6 text-white shadow-[0_24px_60px_-28px_rgba(161,75,146,0.5)] sm:p-9"
        >
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="section-eyebrow-light">Tu espacio seguro desde casa</p>
              <h2 className="font-title text-3xl font-semibold text-white sm:text-4xl">
                ¿Prefieres conversar antes de acudir a la clínica?
              </h2>
            </div>
            <p className="font-script text-2xl text-[#F8EFF6]">Sin juicios, a tu ritmo</p>
          </div>
          <SavSteps />
        </div>
      </div>
    </div>
  );
}
