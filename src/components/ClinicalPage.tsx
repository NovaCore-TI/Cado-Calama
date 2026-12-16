import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, MapPin, Stethoscope } from 'lucide-react';
import { CLINIC, TES_URL, whatsappUrl } from '@/lib/clinic';
import { DentalinkLink } from '@/components/DentalinkLink';
import { BrandRhythmPills } from '@/components/BrandPills';
import { ScrollReveal } from '@/components/ScrollReveal';
import { OrofacialPainMap } from '@/components/OrofacialPainMap';

export function ClinicalPage({
  title,
  eyebrow,
  intro,
  sections,
  image = '/brand/recepcion-acogida-cado-calama.webp',
  imageAlt = 'Atención odontológica cercana y tecnología clínica de CADO en Calama',
  specialist,
  showPainMap = false,
  whatsappTopic,
}: {
  title: string;
  eyebrow: string;
  intro: string;
  sections: { title: string; text: string }[];
  image?: string;
  imageAlt?: string;
  specialist?: { name: string; role: string; href: string };
  showPainMap?: boolean;
  whatsappTopic?: string;
}) {
  return (
    <div id="cado-clinical" className="cado-dental-canvas text-[#513D49]">
      <ScrollReveal rootId="cado-clinical" />

      {/* Hero Editorial A+C */}
      <section className="relative overflow-hidden border-b border-[#E2E7E7] bg-[#F6F8F8]/62 px-6 py-14 sm:px-8 sm:py-20 lg:py-24">
        <div
          className="cado-aura pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#A14B92]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="space-y-6">
            <p className="cado-hero-stagger-1 section-eyebrow">{eyebrow}</p>
            <h1 className="cado-hero-stagger-2 font-title text-4xl font-semibold leading-[1.08] tracking-[-0.015em] text-[#513D49] text-balance sm:text-5xl lg:text-6xl">
              {title}
            </h1>
            <p className="cado-hero-stagger-3 max-w-xl text-sm leading-8 text-[#5C4E57] sm:text-base">{intro}</p>
            <div className="cado-hero-stagger-4 pt-1">
              <DentalinkLink label="Coordinar evaluación presencial" primary />
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div
              data-parallax="14"
              className="flex-1 rounded-[2.2rem] border border-[#E2E7E7] bg-white p-3 shadow-[0_24px_60px_-28px_rgba(81,61,73,0.2)]"
            >
              <div className="overflow-hidden rounded-[1.6rem]">
                <Image
                  src={image}
                  alt={imageAlt}
                  width={1024}
                  height={768}
                  priority
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="cado-hero-photo aspect-[4/3] w-full object-cover object-center"
                />
              </div>
            </div>
            <BrandRhythmPills className="hidden shrink-0 sm:flex" />
          </div>
        </div>
      </section>

      {/* Pilares numerados */}
      <section className="mx-auto max-w-6xl px-6 py-16 sm:px-8 sm:py-20">
        <div data-reveal className="mb-10 max-w-2xl space-y-3">
          <p className="section-eyebrow">Abordaje clínico en CADO</p>
          <h2 className="font-title text-3xl font-semibold leading-tight sm:text-4xl">
            Cómo evaluamos y cuidamos tu salud en esta área
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {sections.map((section, index) => (
            <article
              key={section.title}
              data-reveal="scale"
              data-tilt
              data-spotlight
              className="cado-hover-card cado-card-accent cado-spotlight-card material-card group overflow-hidden rounded-[2rem] p-7 sm:p-8"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F8EFF6] text-[#A14B92] transition-colors group-hover:bg-[#A14B92] group-hover:text-white">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-title text-3xl font-semibold text-[#B3BFBF]/70 transition-colors group-hover:text-[#A14B92]/45">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>
              <h3 className="mt-5 font-title text-2xl font-semibold leading-snug text-[#513D49] sm:text-3xl">
                {section.title}
              </h3>
              <p className="mt-3 text-sm leading-8 text-[#5C4E57]">{section.text}</p>
            </article>
          ))}
        </div>

        {specialist && (
          <div
            data-reveal
            className="material-card-tonal mt-8 flex flex-col items-start justify-between gap-5 rounded-[2rem] p-6 sm:flex-row sm:items-center sm:p-8"
          >
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F8EFF6] text-[#A14B92]">
                <Stethoscope className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8A3D7D]">
                  Especialista de referencia en CADO
                </p>
                <h3 className="mt-1 font-title text-2xl font-semibold text-[#513D49]">{specialist.name}</h3>
                <p className="text-xs text-[#5C4E57] sm:text-sm">{specialist.role}</p>
              </div>
            </div>
            <Link href={specialist.href} className="btn-cado-secondary material-button shrink-0 text-sm font-semibold">
              <span>Conocer perfil del especialista</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </section>

      {showPainMap && <OrofacialPainMap />}

      {/* Banda editorial morada de cierre (20% Morado CADO) */}
      <section className="mx-auto max-w-6xl px-6 pb-20 sm:px-8">
        <div
          data-reveal="scale"
          className="cado-purple-band relative overflow-hidden rounded-[2.4rem] p-7 text-white shadow-[0_24px_60px_-28px_rgba(161,75,146,0.55)] sm:p-11"
        >
          <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div className="space-y-4">
              <p className="font-script text-2xl text-[#F8EFF6]">Sin juicios, en el centro de Calama</p>
              <h2 className="font-title text-3xl font-semibold leading-tight text-white sm:text-4xl">
                Un equipo cercano para acompañarte desde la primera evaluación
              </h2>
              <p className="text-sm leading-7 text-white/90">
                Cada tratamiento comienza con una evaluación presencial. Conversamos sobre tus molestias, explicamos los hallazgos y acordamos contigo los siguientes pasos.
              </p>
              <a
                href={CLINIC.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-white underline underline-offset-4 hover:text-[#F8EFF6]"
              >
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{CLINIC.address} · Ver ubicación</span>
              </a>
            </div>

            <div className="rounded-3xl bg-white p-5 text-[#513D49] shadow-lg sm:p-6">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-[#8A3D7D]">
                ¿Cómo prefieres avanzar?
              </p>
              <div className="flex flex-col gap-3">
                <a
                  href={whatsappUrl(
                    `Hola equipo de CADO Calama, les escribo desde la web porque me gustaría consultar por ${whatsappTopic ?? title}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-cado-primary material-button w-full text-sm font-semibold"
                >
                  Consultar por WhatsApp
                </a>
                <Link href={TES_URL} className="btn-cado-secondary material-button w-full text-sm font-semibold">
                  Encuesta TES y SAV · Dr. Javier Beiza
                </Link>
                <Link href="/equipo" className="cado-link-sweep mt-1 justify-center text-xs">
                  <span>Conoce a todo el equipo CADO</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
