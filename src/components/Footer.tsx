import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Clock, ArrowUpRight } from 'lucide-react';
import { CLINIC, JAVIER_PROFILE, TES_URL, SAV_URL, whatsappUrl } from '@/lib/clinic';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';

export const Footer = () => (
  <footer className="cado-plum-band relative z-10 mt-auto overflow-hidden text-white">
    {/* Franja superior cromática CADO (Gris Cromo -> Morado -> Gris Cromo) */}
    <div className="h-1 w-full bg-gradient-to-r from-[#B3BFBF] via-[#A14B92] to-[#B3BFBF]" aria-hidden="true" />
    <div>
      <div className="mx-auto max-w-7xl space-y-10 px-6 pb-20 pt-14 sm:px-8 sm:pb-20 sm:pt-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.2fr_1.1fr_1fr_1fr]">
          <div className="space-y-4">
            <Link href="/" className="inline-block rounded-xl transition-opacity hover:opacity-90">
              <Image
                src="/brand/cado-logo-white.png"
                alt="CADO Centro Avanzado de Dolor Orofacial"
                width={708}
                height={200}
                sizes="196px"
                className="h-14 w-auto object-contain"
              />
            </Link>
            <p className="font-title text-2xl font-semibold leading-snug text-white">
              CADO · Centro Avanzado de Dolor Orofacial
            </p>
            <p className="text-xs leading-6 text-[#ECE7EA]">
              Espacio clínico integral en Calama dedicado al tratamiento del dolor orofacial, urgencias, endodoncia, TTM y rehabilitación con vocación humana.
            </p>
            <p className="font-script text-xl text-[#F8EFF6]">Más que dientes, cuidamos personas.</p>
          </div>

          <div className="space-y-4 text-xs">
            <h2 className="font-bold uppercase tracking-[0.16em] text-[#F8EFF6]">Ubicación y atención</h2>
            <a
              href={CLINIC.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2 leading-6 text-[#ECE7EA] hover:text-white hover:underline"
            >
              <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#F8EFF6]" aria-hidden="true" />
              <span>{CLINIC.address}</span>
              <span className="sr-only"> (Google Maps, abre otra pestaña)</span>
            </a>
            <div className="space-y-2">
              <iframe
                title="Mini mapa de CADO en Vivar 1580, Calama"
                src={CLINIC.mapEmbedUrl}
                width="320"
                height="160"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-40 w-full rounded-2xl border border-white/20 bg-[#F6F8F8] shadow-sm"
              />
              <a
                href={CLINIC.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-white underline underline-offset-4 hover:text-[#F8EFF6]"
              >
                <span>Ver en Google Maps</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sr-only"> (abre otra pestaña)</span>
              </a>
            </div>
            <p className="flex items-start gap-2 leading-6 text-[#ECE7EA]">
              <Clock className="mt-1 h-4 w-4 shrink-0 text-[#F8EFF6]" aria-hidden="true" />
              <span>Consultas presenciales coordinadas y urgencias.</span>
            </p>
            <ul className="space-y-2.5">
              {CLINIC.phones.map((phone, i) => (
                <li key={phone.number}>
                  <a
                    href={whatsappUrl(
                      `Hola ${phone.name}, vi su contacto en la web de CADO Calama y me gustaría hacer una consulta para coordinar una evaluación.`,
                      phone.number,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-[#ECE7EA] hover:text-white hover:underline"
                  >
                    <WhatsAppIcon className="h-4 w-4 shrink-0 text-emerald-300" />
                    <span>{phone.name} · {phone.display}</span>
                    {i === 0 && <span className="sr-only"> · Contacto prioritario</span>}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4 text-xs">
            <h2 className="font-bold uppercase tracking-[0.16em] text-[#F8EFF6]">Especialidades</h2>
            <ul className="space-y-3 leading-6 text-[#ECE7EA]">
              {[
                ['Trastornos Temporomandibulares (TTM) y Bruxismo', '/trastornos-ttm-bruxismo'],
                ['Endodoncia (Tratamientos de conducto)', '/endodoncia-calama'],
                ['Urgencias Dentales y Dolor Agudo', '/urgencias'],
                ['Atención con Acompañamiento a Pacientes con Miedo (Dr. Javier Beiza)', JAVIER_PROFILE],
                ['Dolor orofacial', '/dolor-orofacial'],
              ].map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-white hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4 text-xs">
            <h2 className="font-bold uppercase tracking-[0.16em] text-[#F8EFF6]">Enlaces del paciente</h2>
            <ul className="space-y-3 leading-6 text-[#ECE7EA]">
              {[
                ['Conoce a nuestros 3 Dentistas', '/equipo'],
                ['Encuesta TES (Tu Espacio Seguro)', TES_URL],
                ['Sesión de Acercamiento Virtual (SAV)', SAV_URL],
                ['Blog de Salud Oral y Dolor Orofacial', '/blog'],
                ['Información adicional', '/recursos'],
                ['Preguntas frecuentes', '/faq'],
                ['Contacto y ubicación', '/contacto'],
              ].map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-white hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="rounded-2xl border border-white/15 bg-white/[0.06] p-4 text-xs leading-6 text-[#ECE7EA]">
          <strong className="text-white">Información para pacientes:</strong> La Sesión de Acercamiento Virtual (SAV) y la encuesta TES permiten conocerte y preparar tu atención. No constituyen un diagnóstico definitivo ni una prescripción de fármacos. Los tratamientos requieren evaluación presencial.
        </p>

        <div className="flex flex-col justify-between gap-4 border-t border-white/15 pt-6 text-xs text-[#ECE7EA] sm:flex-row sm:items-center">
          <div className="space-y-2">
            <nav aria-label="Privacidad y condiciones" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-white">
              <Link href="/privacidad" className="underline underline-offset-4 hover:text-[#F8EFF6]">Política de privacidad</Link>
              <Link href="/condiciones" className="underline underline-offset-4 hover:text-[#F8EFF6]">Condiciones de servicio</Link>
            </nav>
            <p>© 2026 CADO · Centro Avanzado de Dolor Orofacial · Calama.</p>
          </div>
          <p>
            Desarrollado por{' '}
            <a
              href="https://github.com/NovaCore-TI"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-white underline underline-offset-4 hover:text-[#F8EFF6]"
            >
              NovaCore<span className="sr-only"> (GitHub del equipo, abre otra pestaña)</span>
            </a>
          </p>
        </div>
      </div>
    </div>
  </footer>
);
