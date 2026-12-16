import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { preload } from 'react-dom';
import { Activity, ArrowRight, CheckCircle2, MapPin, Quote, ShieldCheck, Users } from 'lucide-react';
import { CLINIC, JAVIER_PROFILE, TES_URL, whatsappUrl } from '@/lib/clinic';
import { DentalinkLink } from '@/components/DentalinkLink';
import { Testimonials } from '@/components/Testimonials';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';
import { ScrollReveal } from '@/components/ScrollReveal';
import { BrandRhythmPills, DentalToothMark } from '@/components/BrandPills';
import { SanctuaryJourney } from '@/components/SanctuaryJourney';
import { SymptomNavigator } from '@/components/SymptomNavigator';
import { OrofacialPainMap } from '@/components/OrofacialPainMap';
import { CareComparison } from '@/components/CareComparison';
import { getServerDatabase } from '@/lib/server-db';
import { TESTIMONIAL_FIELDS, type Testimonial } from '@/lib/testimonials';
import { serializeStructuredData } from '@/lib/site';
import { websiteStructuredData } from '@/lib/structured-data';

export const metadata: Metadata = {
  ...publicMetadata({
    path: '/',
    title: 'CADO Odontología Calama | Dolor Orofacial y Urgencias Dentales',
    description: 'Centro odontológico en Calama dedicado al dolor orofacial, urgencias dentales, endodoncia y TTM. Atención especializada con un trato cercano y humano.',
    absolute: true,
  }),
  verification: {
    google: 'XCM3K6qzBuhYRpq4HRw3miHEbyvvM3E1abFt731BmuE',
  },
};

const marqueeHighlights = [
  'Centro Avanzado de Dolor Orofacial',
  'Urgencias Dentales en Calama',
  'Endodoncia de Precisión',
  'TTM y Bruxismo',
  'Pacto de la Mano Levantada',
  'Tecnología Digital CAD/CAM',
  'Edificio Espacio Parque · Of. 203',
];

const pillars = [
  {
    number: '01',
    icon: Activity,
    title: 'Identificamos la causa de tu dolor',
    text: 'Diferenciamos el dolor de origen dental, muscular, articular o neurálgico para aplicar el tratamiento exacto sin improvisaciones ni soluciones temporales.',
  },
  {
    number: '02',
    icon: Users,
    title: 'Tratamientos de alta precisión',
    text: 'Desde endodoncias y manejo de trastornos temporomandibulares (TTM) hasta urgencias agudas, cubiertos por profesionales dedicados a cada área.',
  },
  {
    number: '03',
    icon: ShieldCheck,
    title: 'Atención a tu propio ritmo',
    text: 'Si sientes aprensión o llevas tiempo postergando tu visita, te recibimos en un entorno libre de reproches, con tiempos amplios de escucha y contención.',
  },
];

const services = [
  {
    badge: 'Alivio oportuno',
    title: 'Urgencias Dentales y Dolor Severo',
    description: 'Atención prioritaria para pulpitis agudas, infecciones, inflamación facial o fracturas imprevistas. Cortamos el dolor de raíz con resolución clínica definitiva.',
    image: '/brand/clinica-cado-calama.webp',
    alt: 'Recepción tranquila y acogedora en la clínica CADO Odontología en Calama',
    href: '/urgencias',
    link: 'Ver protocolo de urgencias',
    featured: true,
  },
  {
    badge: 'Preservación dental',
    title: 'Endodoncia y Dolor Dental Complejo',
    description: 'Tratamiento especializado del tejido pulpar infectado o inflamado para eliminar infecciones internas profundas y preservar tus dientes naturales sin molestias.',
    image: '/brand/tecnologia-digital-cado-calama.webp',
    alt: 'Tecnología digital CAD/CAM y escáner intraoral utilizados en CADO',
    href: '/endodoncia-calama',
    link: 'Conoce el área de Endodoncia',
    featured: false,
  },
  {
    badge: 'Función articular',
    title: 'Trastornos Temporomandibulares (TTM) y Bruxismo',
    description: 'Diagnóstico y tratamiento del dolor en mandíbula, chasquidos articulares, contracturas de cuello, cefaleas tensionales y desgaste por apretamiento diurno o nocturno.',
    image: '/brand/escucha-clinica-cado-calama.webp',
    alt: 'Atención y escucha de las molestias de un paciente en CADO',
    href: '/trastornos-ttm-bruxismo',
    link: 'Saber más sobre TTM y articulación',
    featured: false,
  },
  {
    badge: 'Acompañamiento emocional',
    title: 'Atención Especializada a Pacientes con Miedo',
    description: 'Para quienes postergan su salud por ansiedad o malas experiencias. Citas extendidas, pausas activas, videollamada previa (SAV) y el Pacto de la Mano Levantada.',
    image: '/brand/atencion-dental-cado-calama.webp',
    alt: 'El Dr. Javier Beiza conversa con un paciente en un ambiente tranquilo',
    href: JAVIER_PROFILE,
    link: 'Conoce al Dr. Javier Beiza y el método sin juicios',
    featured: true,
    softTint: true,
  },
];

const teamQuickLinks = [
  { name: 'Dr. Javier Beiza', role: 'Urgencias y Miedo Dental', href: JAVIER_PROFILE },
  { name: 'Dr. Juan Cruz Mandiola', role: 'TTM y Dolor Orofacial', href: '/equipo/dr-juan-cruz-mandiola' },
  { name: 'Dr. Óscar Albanés', role: 'Endodoncia', href: '/equipo/dr-oscar-albanes-hidalgo' },
];

async function loadInitialTestimonials(): Promise<Testimonial[] | undefined> {
  try {
    const { data, error } = await getServerDatabase()
      .from('testimonios')
      .select(TESTIMONIAL_FIELDS)
      .eq('publicado', true)
      .order('created_at', { ascending: false })
      .limit(60);
    if (error || !Array.isArray(data)) return undefined;
    return data as Testimonial[];
  } catch {
    return undefined;
  }
}

export default async function HomePage() {
  preload('/fonts/cormorant-home-title.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  preload('/fonts/cormorant-garamond-italic-600.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  const initialTestimonials = await loadInitialTestimonials();

  return (
    <div id="cado-home" className="home-page cado-dental-canvas text-[#513D49]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeStructuredData(websiteStructuredData()) }}
      />
      <ScrollReveal rootId="cado-home" />

      {/* 1. HERO BOUTIQUE EDITORIAL + AURA ORGÁNICA + MOTIVO DENTAL SUTIL (60% Blanco) */}
      <section className="cado-dental-canvas relative overflow-hidden border-b border-[#E2E7E7]">
        <div
          className="cado-aura pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#A14B92]/11 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="cado-aura pointer-events-none absolute -bottom-24 left-1/4 h-80 w-80 rounded-full bg-[#B3BFBF]/22 blur-3xl"
          style={{ animationDelay: '-4s' }}
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14 lg:py-24">
          <div className="space-y-6">
            <a
              href={CLINIC.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#E2E7E7] bg-white/95 px-4 py-2 text-xs font-semibold text-[#513D49] shadow-sm transition hover:border-[#A14B92]/50 hover:bg-[#F8EFF6] hover:text-[#8A3D7D]"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#A14B92]" aria-hidden="true" />
              <span>{CLINIC.address}</span>
              <span className="sr-only"> (ver en Google Maps, abre otra pestaña)</span>
            </a>

            <p className="section-eyebrow">Diagnóstico, alivio y cuidado humano en Calama</p>

            <h1 className="home-hero-title font-title text-4xl font-semibold leading-[1.04] tracking-[-0.02em] text-[#513D49] text-balance sm:text-6xl lg:text-[4.5rem]">
              CADO: Centro Avanzado de{' '}
              <em className="font-[family-name:var(--font-cormorant)] italic font-semibold text-[#A14B92]">
                Dolor Orofacial
              </em>
            </h1>

            <p className="max-w-xl text-base leading-8 text-[#5C4E57] sm:text-lg">
              En CADO entendemos el impacto que el dolor genera en tu calidad de vida. Contamos con un equipo clínico especializado en diagnosticar y tratar el dolor dental, muscular, articular y neurálgico. Un espacio en Calama diseñado para brindarte un alivio seguro, oportuno y con un trato profundamente humano.
            </p>

            {/* CTAs visibles above-the-fold */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link href={TES_URL} className="btn-cado-primary material-button text-sm font-semibold">
                <span>Diseñar mi atención (TES + SAV)</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/urgencias" className="btn-cado-secondary material-button text-sm font-semibold">
                <span>Urgencias dentales hoy</span>
              </Link>
            </div>

            <ul className="grid gap-3 border-t border-[#E2E7E7] pt-6 text-sm font-medium text-[#513D49] sm:grid-cols-3">
              {[
                'Enfoque multidisciplinario del dolor',
                'Atención sin juicios ni prisas',
                'Tecnología diagnóstica y resolución oportuna',
              ].map((text) => (
                <li key={text} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
                  <span className="text-xs leading-5 sm:text-[13px]">{text}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Composición fotográfica editorial en capas + Píldoras de ritmo de marca */}
          <div className="relative mx-auto flex w-full max-w-[590px] items-center gap-3.5">
            <div className="relative flex-1 pb-6 sm:pb-0">
              {/* Badge superior flotante de credibilidad clínica */}
              <div className="cado-hero-note absolute -top-4 left-4 z-10 inline-flex items-center gap-2 rounded-full border border-[#E2E7E7] bg-white/95 px-3.5 py-1.5 text-[11px] font-semibold text-[#513D49] shadow-md backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-[#A14B92]" aria-hidden="true" />
                <span>3 Especialistas Registro SIS · Calama</span>
              </div>

              <div className="rounded-[2.4rem] border border-[#E2E7E7] bg-[#F6F8F8] p-3 shadow-[0_28px_70px_-30px_rgba(81,61,73,0.28)] sm:p-3.5">
                <div className="overflow-hidden rounded-[1.8rem] bg-white">
                  <Image
                    src="/brand/atencion-dental-cado-calama.webp"
                    alt="Conversación cercana durante una atención en CADO Odontología en Calama"
                    width={900}
                    height={700}
                    priority
                    sizes="(max-width: 1024px) 100vw, 46vw"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
              </div>

              <div className="cado-hero-note cado-float-slow material-card absolute -bottom-5 left-4 right-4 flex items-center gap-3.5 rounded-2xl p-4 sm:left-auto sm:right-5 sm:max-w-xs">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F8EFF6] text-[#A14B92]">
                  <DentalToothMark className="h-6 w-6" />
                </span>
                <div>
                  <p className="font-script text-xl font-bold leading-tight text-[#A14B92]">
                    Más que dientes, cuidamos personas.
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#5C4E57]">
                    Atención humana en Calama
                  </p>
                </div>
              </div>
            </div>

            <BrandRhythmPills className="hidden shrink-0 sm:flex" />
          </div>
        </div>
      </section>

      {/* CINTA EDITORIAL DE CREDENCIALES (Marquee sereno con ícono dental minimalista) */}
      <div
        className="cado-marquee-wrap overflow-hidden border-b border-[#E2E7E7] bg-[#F6F8F8] py-3.5"
        aria-hidden="true"
      >
        <div className="cado-marquee-track items-center gap-8">
          {[...marqueeHighlights, ...marqueeHighlights].map((label, idx) => (
            <div key={`${label}-${idx}`} className="inline-flex shrink-0 items-center gap-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#513D49]/85">
              <DentalToothMark className="h-4 w-4 text-[#A14B92]" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 2. ENFOQUE INTEGRAL (60% Blanco puro + Numeración Editorial + Acento superior) */}
      <section className="mx-auto max-w-7xl px-6 py-20 sm:px-8 sm:py-24">
        <div className="mb-14 grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <div data-reveal className="space-y-4">
            <p className="section-eyebrow">Nuestro enfoque clínico</p>
            <h2 className="font-title text-4xl font-semibold leading-[1.1] tracking-[-0.015em] sm:text-5xl text-balance">
              Un enfoque integral para aliviar y proteger tu bienestar
            </h2>
          </div>
          <p data-reveal className="text-sm leading-8 text-[#5C4E57] sm:text-base">
            Cada molestia requiere un origen claro y una solución precisa. Abordamos tu salud desde la raíz del problema con empatía, diagnóstico diferencial y tecnología digital.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {pillars.map(({ number, icon: Icon, title, text }) => (
            <article
              key={title}
              data-reveal="scale"
              data-tilt
              className="cado-hover-card cado-card-accent cado-card-glass group relative overflow-hidden rounded-[2rem] p-7 sm:p-8"
            >
              <span className="cado-watermark-num absolute -bottom-5 right-3 text-[7.5rem]" aria-hidden="true">
                {number}
              </span>
              <div className="relative flex items-center justify-between">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8EFF6] text-[#A14B92] transition-colors group-hover:bg-[#A14B92] group-hover:text-white">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="font-title text-3xl font-semibold text-[#B3BFBF]/75 transition-colors group-hover:text-[#A14B92]/60">
                  {number}
                </span>
              </div>
              <h3 className="relative mt-6 font-title text-2xl font-semibold leading-snug text-[#513D49]">
                {title}
              </h3>
              <p className="relative mt-3 text-sm leading-7 text-[#5C4E57]">{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* MAPA ANATÓMICO INTERACTIVO DE DOLOR OROFACIAL */}
      <OrofacialPainMap />

      {/* 3. ESPECIALIDADES CLÍNICAS: ORIENTADOR INTERACTIVO + BENTO ASIMÉTRICO (15% Gris Cromo translúcido) */}
      <section id="especialidades" className="scroll-mt-32 border-y border-[#E2E7E7] bg-[#F6F8F8]/58 py-20 backdrop-blur-[1px] sm:py-24">
        <div className="mx-auto max-w-7xl space-y-12 px-6 sm:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div data-reveal className="max-w-3xl space-y-4">
              <p className="section-eyebrow">Especialidades y servicios clínicos</p>
              <h2 className="font-title text-4xl font-semibold leading-[1.1] tracking-[-0.015em] sm:text-5xl text-balance">
                Soluciones clínicas avanzadas para cada tipo de dolor
              </h2>
              <p className="text-sm leading-8 text-[#5C4E57] sm:text-base">
                Diagnóstico de precisión y tratamientos especializados combinados con calidez humana.
              </p>
            </div>
            <Link href="/dolor-orofacial" className="cado-link-sweep self-start text-sm lg:self-end">
              <span>Ver enfoque en dolor orofacial</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Orientador interactivo "¿Qué sientes hoy?" */}
          <SymptomNavigator />

          {/* Grilla Editorial Bento Asimétrica (7+5 / 5+7) */}
          <div className="grid gap-6 lg:grid-cols-12">
            {services.map((service) => (
              <article
                key={service.href}
                data-reveal="scale"
                data-tilt
                className={`cado-hover-card cado-card-accent material-card overflow-hidden rounded-[2rem] ${
                  service.featured
                    ? 'grid lg:col-span-7 md:grid-cols-[0.95fr_1.05fr]'
                    : 'flex flex-col lg:col-span-5'
                } ${service.softTint ? 'border-[#A14B92]/25 bg-[#F8EFF6]/55' : 'bg-white'}`}
              >
                <div
                  className={`relative overflow-hidden bg-[#F6F8F8] ${
                    service.featured ? 'aspect-[16/10] md:aspect-auto md:h-full' : 'aspect-[16/10]'
                  }`}
                >
                  <Image
                    src={service.image}
                    alt={service.alt}
                    width={640}
                    height={420}
                    sizes={service.featured ? '(max-width: 1024px) 100vw, 35vw' : '(max-width: 1024px) 100vw, 40vw'}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8EFF6] px-3 py-1 text-[11px] font-bold text-[#8A3D7D]">
                      <DentalToothMark className="h-3.5 w-3.5 text-[#A14B92]" />
                      <span>{service.badge}</span>
                    </span>
                    <h3 className="mt-3.5 font-title text-2xl font-semibold leading-tight text-[#513D49] sm:text-[1.7rem]">
                      {service.title}
                    </h3>
                    <p className="mt-3 text-sm leading-7 text-[#5C4E57]">
                      {service.description}
                    </p>
                  </div>
                  <div className="mt-6 border-t border-[#E2E7E7] pt-4">
                    <Link href={service.href} className="cado-link-sweep min-h-6 text-sm">
                      <span>{service.link}</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. BANDA EDITORIAL MORADA #A14B92 + MOTIVO DENTAL + REFUGIO INTERACTIVO (20% Morado CADO) */}
      <SanctuaryJourney />

      {/* COMPARATIVA EDITORIAL CARTESIAN (1px líneas finas) */}
      <CareComparison />

      {/* 5. NUESTRO EQUIPO EN CALAMA (Blanco 60% + Blur-to-sharp photo) */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 sm:px-8 sm:py-24 lg:grid-cols-2 lg:gap-16">
        <div data-reveal="blur" className="relative mb-8 lg:mb-4">
          <div className="rounded-[2.4rem] border border-[#E2E7E7] bg-[#F6F8F8] p-3 shadow-[0_24px_56px_-28px_rgba(81,61,73,0.22)]">
            <Image
              src="/brand/escucha-clinica-cado-calama.webp"
              alt="Escucha y acompañamiento durante una consulta en CADO"
              width={900}
              height={650}
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="aspect-[5/4] w-full rounded-[1.8rem] object-cover"
            />
          </div>
          <blockquote className="material-card absolute -bottom-8 left-4 right-4 rounded-2xl p-5 sm:left-6 sm:right-6">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F8EFF6] text-[#A14B92]">
                <Quote className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-script text-xl font-bold leading-snug text-[#A14B92]">
                  Aliviar tu dolor es devolverte el bienestar.
                </p>
                <p className="mt-1 text-xs font-medium text-[#5C4E57]">
                  Más que dientes, cuidamos personas · Equipo CADO Calama
                </p>
              </div>
            </div>
          </blockquote>
        </div>

        <div data-reveal className="space-y-6">
          <p className="section-eyebrow">Nuestro equipo en Calama</p>
          <h2 className="font-title text-4xl font-semibold leading-[1.1] tracking-[-0.015em] sm:text-5xl text-balance">
            Un centro especializado en Calama para recuperar tu calidad de vida
          </h2>
          <p className="text-sm leading-8 text-[#5C4E57] sm:text-base">
            Vivir con dolor dental, articular o neural no es normal ni debe volverse parte de tu rutina. En CADO combinamos más de una década de experiencia clínica con tecnología digital y un equipo multidisciplinario que comprende las exigencias y ritmos de Calama. Aquí no existen diagnósticos apresurados ni juicios por el estado actual de tu boca: encontramos el origen exacto de tu molestia y te acompañamos paso a paso.
          </p>

          <div className="grid grid-cols-3 gap-3 rounded-3xl border border-[#E2E7E7] bg-white/95 p-4 shadow-sm">
            {[
              ['+13', 'Años de trayectoria clínica'],
              ['3', 'Especialistas Registro SIS'],
              ['15m', 'Orientación virtual SAV'],
            ].map(([metric, label]) => (
              <div key={label} className="text-center sm:text-left">
                <strong className="block font-title text-3xl font-semibold leading-none text-[#A14B92] sm:text-4xl">
                  {metric}
                </strong>
                <span className="mt-1.5 block text-[11px] font-medium leading-4 text-[#5C4E57]">{label}</span>
              </div>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {teamQuickLinks.map((doc) => (
              <Link
                key={doc.href}
                href={doc.href}
                className="cado-hover-card cado-card-accent overflow-hidden rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-3.5 transition hover:bg-white"
              >
                <strong className="block text-xs font-bold text-[#513D49]">{doc.name}</strong>
                <span className="mt-1 block text-[11px] font-medium text-[#8A3D7D]">{doc.role}</span>
              </Link>
            ))}
          </div>

          <div className="pt-1">
            <Link href="/equipo" className="btn-cado-secondary material-button text-sm font-semibold">
              <span>Conoce a nuestro equipo</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. TESTIMONIOS (Poppins + Gris Cromo suave) */}
      <Testimonials initialItems={initialTestimonials} />

      {/* 7. CIERRE CTA EDITORIAL EN MORADO CADO (#A14B92 — firma cromática 20% + silueta dental monumental) */}
      <section className="cado-dental-canvas px-6 py-20 sm:px-8 sm:py-24">
        <div
          data-reveal="scale"
          className="cado-purple-band relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] px-6 py-12 text-white shadow-[0_28px_70px_-28px_rgba(161,75,146,0.52)] sm:px-12 sm:py-16"
        >
          <div
            className="cado-aura pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/12 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="cado-aura pointer-events-none absolute -bottom-24 left-12 h-72 w-72 rounded-full bg-[#513D49]/35 blur-3xl"
            style={{ animationDelay: '-4s' }}
            aria-hidden="true"
          />

          <div className="relative grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div className="space-y-4">
              <p className="font-script text-2xl text-[#F8EFF6] sm:text-3xl">
                Estamos aquí para escucharte
              </p>
              <h2 className="font-title text-4xl font-semibold leading-[1.1] text-white sm:text-5xl text-balance">
                Dar el primer paso hacia tu alivio no tiene por qué ser difícil
              </h2>
              <p className="max-w-2xl text-sm leading-8 text-white/90 sm:text-base">
                Si necesitas atención de urgencia, resolver un dolor orofacial persistente o deseas conocer cómo trabajamos antes de acudir a la clínica, estamos aquí para ayudarte.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex-1 rounded-3xl border border-white/15 bg-white p-6 text-[#513D49] shadow-xl">
                <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-[#8A3D7D]">
                  Elige cómo empezar
                </p>
                <div className="flex flex-col gap-3">
                  <DentalinkLink label="Agendar Evaluación Presencial" compact primary fullWidth />
                  <Link href={TES_URL} className="btn-cado-secondary material-button w-full text-sm font-semibold">
                    Encuesta de Confort y SAV (Pacientes con Temor)
                  </Link>
                  <a
                    href={whatsappUrl('Hola Dr. Javier Beiza, le escribo desde la web de CADO Calama. Tengo una urgencia dental y quisiera consultar si hay disponibilidad para atenderme pronto.')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="material-button w-full bg-emerald-800 text-sm font-semibold text-white transition hover:bg-emerald-900"
                  >
                    <WhatsAppIcon className="h-5 w-5" />
                    <span>WhatsApp Urgencias CADO</span>
                  </a>
                </div>
              </div>
              <BrandRhythmPills className="hidden shrink-0 sm:flex" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
