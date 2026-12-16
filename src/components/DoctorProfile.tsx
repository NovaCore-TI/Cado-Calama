import { publicMetadata } from '@/lib/seo';
import type { Metadata } from 'next';
import Image from 'next/image';
import { Award, CheckCircle2, Clock, MapPin, ShieldCheck } from 'lucide-react';
import { CLINIC, whatsappUrl } from '@/lib/clinic';
import { DentalinkLink } from './DentalinkLink';
import { WhatsAppIcon } from './WhatsAppIcon';
import { SavSteps } from './SavSteps';
import { BrandRhythmPills, BrandShieldMotif, DentalToothMark } from './BrandPills';
import { ScrollReveal } from './ScrollReveal';
import { serializeStructuredData } from '@/lib/site';
import { dentistStructuredData } from '@/lib/structured-data';

// Temas de cada especialista para su ficha de Google (SEO local).
const KNOWS_ABOUT = {
  'dr-juan-cruz-mandiola': ['Trastornos temporomandibulares (TTM)', 'Dolor orofacial', 'Bruxismo'],
  'dr-oscar-albanes-hidalgo': ['Endodoncia', 'Tratamiento de conducto', 'Dolor dental agudo'],
} as const;

export const profiles = {
  juan: {
    path: "/equipo/dr-juan-cruz-mandiola",
    contact: CLINIC.phones[1],
    initials: "JC",
    clinicImage: "/brand/ttm-atm-cado-calama.webp",
    clinicImageAlt: "Modelo anatómico craneomandibular e imagen de articulación ATM para evaluaciones de dolor orofacial y TTM en CADO Calama",
    eyebrow: "CADO Odontología · Especialista en Trastornos Temporomandibulares y Dolor Orofacial",
    title: "Alivio preciso para el dolor mandibular, articular y muscular",
    introduction: "El dolor orofacial crónico, el apriete dentario y la tensión en la mandíbula afectan profundamente tu descanso y tu calidad de vida. Como especialista en TTM y Dolor Orofacial, me dedico a identificar el origen neuromuscular y articular exacto de tu molestia, ofreciéndote un tratamiento basado en evidencia científica, sin improvisaciones y diseñado para devolverle el equilibrio funcional a tu rostro.",
    seoTitle: "Dr. Juan Cruz Mandiola | Especialista en Dolor Orofacial y TTM en Calama",
    description: "Diagnóstico y tratamiento avanzado del dolor mandibular, bruxismo, cefaleas tensionales y trastornos de la ATM en CADO Calama con el Dr. Juan Cruz Mandiola.",
    bookingLabel: "1. Agendar Evaluación de Dolor Orofacial / TTM",
    whatsappLabel: "2. Consultar dudas por WhatsApp",
    assurances: [
      "Especialista certificado con registro en la Superintendencia de Salud (SIS)",
      "Diagnóstico diferencial clínico y articular de la ATM",
      "Terapias conservadoras y manejo integral del bruxismo",
    ],
    badgeSpecialty: "Especialista en TTM y Dolor Orofacial",
    badgeCaption: "Atención especializada en Calama",
    pillarsTitle: "Un diagnóstico certero para un dolor que no tiene por qué ser crónico",
    pillarsIntro: "Abordamos los trastornos de la articulación temporomandibular y las sobrecargas musculares desde la raíz, descartando confusiones diagnósticas comunes como jaquecas o molestias de oído.",
    pillars: [
      ["Evaluación integral de la ATM", "Examen minucioso de la dinámica mandibular, ruidos articulares (chasquidos o crepitaciones), desvíos y limitaciones en la apertura bucal para un diagnóstico claro."],
      ["Manejo de bruxismo y tensión muscular", "Tratamiento del apriete y rechinamiento diurno o nocturno, aliviando la fatiga de los músculos masticatorios, contracturas cervicales y cefaleas tensionales."],
      ["Terapias conservadoras y personalizadas", "Diseño de planos de estabilización oclusal (férulas) de alta precisión, farmacoterapia adaptada y pautas de autocuidado fisioterapéutico neuromuscular."],
      ["Tiempos de consulta dedicados", "Citas sin apuro para escuchar la evolución de tu dolor, revisar antecedentes y coordinar revisiones periódicas compatibles con los turnos de trabajo en Calama."],
    ],
    technologyTitle: "Tecnología avanzada para evaluar tu función mandibular",
    technology: "Utilizamos herramientas de palpación clínica estandarizada, análisis oclusal digital y apoyo de imágenes radiográficas y tomográficas para diseñar planos de relajación que se ajustan al milímetro, protegiendo tus dientes y estabilizando la articulación.",
    technologyChecks: [
      "Cirujano Dentista y Especialista en TTM y Dolor Orofacial (Reg. SIS)",
      "Diagnóstico diferencial en cefaleas y dolores faciales atípicos",
      "Planos de desprogramación oclusal confeccionados a medida",
      "Enfoque multidisciplinario coordinado con el equipo CADO",
    ],
  },
  oscar: {
    path: "/equipo/dr-oscar-albanes-hidalgo",
    contact: CLINIC.phones[2],
    initials: "OA",
    clinicImage: "/brand/endodoncia-mecanizada-cado-calama.webp",
    clinicImageAlt: "Modelo anatómico de conductos radiculares y radiografía panorámica para endodoncia mecanizada en CADO Calama",
    eyebrow: "CADO Odontología · Especialista en Endodoncia (Tratamientos de Conducto)",
    title: "Precisión microscópica para salvar tus dientes y eliminar el dolor",
    introduction: "El dolor dental agudo provocado por una inflamación o infección en el nervio del diente requiere una intervención rápida, exacta y sin dolor. Como especialista en Endodoncia, empleo magnificación y tecnología rotatoria moderna para desinfectar y sellar los conductos radiculares, cortando la molestia de raíz y permitiéndote conservar tu diente natural con total seguridad y confort.",
    seoTitle: "Dr. Óscar Albanés Hidalgo | Especialista en Endodoncia en Calama",
    description: "Tratamiento de conducto avanzado y alivio del dolor dental agudo en Calama con el Dr. Óscar Albanés Hidalgo. Especialista en Endodoncia en CADO Odontología.",
    bookingLabel: "1. Agendar Tratamiento de Endodoncia / Conducto",
    whatsappLabel: "2. Consultar Urgencia de Dolor Dental por WhatsApp",
    assurances: [
      "Especialista certificado en Endodoncia inscrito en el Registro SIS",
      "Instrumentación rotatoria y localizadores apicales de alta precisión",
      "Enfoque en preservación del diente natural",
    ],
    badgeSpecialty: "Especialista en Endodoncia",
    badgeCaption: "Preservación dental avanzada en Calama",
    pillarsTitle: "Tratamientos de conducto indoloros, predecibles y en menos sesiones",
    pillarsIntro: "Dejamos atrás los tratamientos de conducto largos e incómodos del pasado gracias a protocolos contemporáneos de mínima invasión y máximo confort.",
    pillars: [
      ["Alivio inmediato de pulpitis e infecciones", "Control eficaz del dolor punzante e invalidante causado por caries profundas, traumatismos o abscesos, eliminando la infección desde el primer momento."],
      ["Tecnología mecanizada de conductos", "Uso de limas rotatorias de níquel-titanio que limpian los conductos con extrema rapidez y anatomía precisa, reduciendo drásticamente el tiempo de sillón."],
      ["Medición digital milimétrica", "Localizadores electrónicos de ápice que calculan la longitud exacta de la raíz del diente sin necesidad de exponer al paciente a exceso de radiografías."],
      ["Enfoque conservador y biológico", "Nuestro objetivo primordial es salvar tu diente natural, evitando la extracción y dejándolo listo para su rehabilitación estética y funcional duradera."],
    ],
    technologyTitle: "Tecnología que cuida tu diente y agiliza tu recuperación",
    technology: "Contamos con radiología digitalizada inmediata y sistemas de irrigación y obturación termoplástica tridimensional que sellan herméticamente el interior del diente. Esto garantiza tratamientos limpios, predecibles y con un postoperatorio prácticamente libre de molestias.",
    technologyChecks: [
      "Cirujano Dentista y Especialista en Endodoncia (Reg. SIS)",
      "Sistemas rotatorios de última generación para procedimientos ágiles",
      "Localizadores electrónicos foraminales para precisión milimétrica",
      "Resolución coordinada de urgencias dentales agudas en CADO",
    ],
  },
} as const;

type Profile = typeof profiles[keyof typeof profiles];

export function doctorMetadata(profile: Profile): Metadata {
  return publicMetadata({
    path: profile.path,
    title: profile.seoTitle,
    description: profile.description,
    absolute: true,
  });
}

export function DoctorProfile({ profile }: { profile: Profile }) {
  const slug = profile.path.replace('/equipo/', '') as keyof typeof KNOWS_ABOUT;

  return (
    <div id={`doctor-${slug}`} className="cado-dental-canvas text-[#513D49]">
      <ScrollReveal rootId={`doctor-${slug}`} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeStructuredData(
            dentistStructuredData(slug, {
              description: profile.description,
              knowsAbout: [...KNOWS_ABOUT[slug]],
            }),
          ),
        }}
      />

      {/* HERO EDITORIAL DEL ESPECIALISTA (homologado con Dr. Javier) */}
      <section className="relative overflow-hidden border-b border-[#E2E7E7] bg-[#F6F8F8]/62 px-6 py-14 sm:px-8 sm:py-20 lg:py-24">
        <div
          className="cado-aura pointer-events-none absolute -right-24 -top-20 h-96 w-96 rounded-full bg-[#A14B92]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="space-y-6">
            <div className="cado-hero-stagger-1 inline-flex items-center gap-2 rounded-full border border-[#E2E7E7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#513D49] shadow-sm">
              <Award className="h-3.5 w-3.5 text-[#A14B92]" aria-hidden="true" />
              <span>{profile.eyebrow}</span>
            </div>

            <h1 className="cado-hero-stagger-2 font-title text-4xl font-semibold leading-[1.08] tracking-[-0.015em] text-[#513D49] text-balance sm:text-5xl lg:text-6xl">
              {profile.title}
            </h1>

            <p className="cado-hero-stagger-3 max-w-2xl text-sm leading-8 text-[#5C4E57] sm:text-base">
              {profile.introduction}
            </p>

            <div className="cado-hero-stagger-4 flex flex-wrap items-start gap-3 pt-1">
              <DentalinkLink compact primary label={profile.bookingLabel} phone={profile.contact.number} />
              <a
                className="btn-cado-secondary material-button text-sm font-semibold"
                href={whatsappUrl(
                  `Hola ${profile.contact.name}, vi su perfil en la web de CADO Calama y me gustaría consultar por una evaluación en ${profile.badgeSpecialty}.`,
                  profile.contact.number,
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0 text-emerald-700" />
                <span>{profile.whatsappLabel}</span>
                <span className="sr-only"> con {profile.contact.name} (abre otra pestaña)</span>
              </a>
            </div>

            <ProfileChecklist items={profile.assurances} />
          </div>

          {/* Ficha Emblema Clínica CADO (en lugar de caja gris vacía) */}
          <div className="flex items-center gap-3.5">
            <div className="flex-1 overflow-hidden rounded-[2.2rem] border border-[#E2E7E7] bg-white p-3 shadow-[0_24px_60px_-28px_rgba(81,61,73,0.22)]">
              <div className="cado-dental-pattern relative flex aspect-[4/3] flex-col items-center justify-center rounded-[1.6rem] bg-gradient-to-br from-[#F8EFF6] via-white to-[#F6F8F8] p-6">
                <div className="absolute right-4 top-4">
                  <BrandShieldMotif className="h-9 w-9" />
                </div>
                <div className="relative flex h-28 w-28 items-center justify-center">
                  <span
                    className="cado-orbit-slow pointer-events-none absolute inset-0 rounded-full border border-dashed border-[#A14B92]/40"
                    aria-hidden="true"
                  />
                  <span className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#A14B92]/30 bg-white font-title text-4xl font-semibold text-[#513D49] shadow-[0_14px_32px_-16px_rgba(161,75,146,0.45)]">
                    {profile.initials}
                  </span>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#A14B92] px-3 py-1 text-[11px] font-semibold text-white shadow-sm">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Especialista Registro SIS</span>
                </span>
              </div>

              <div className="mt-3 space-y-1 rounded-2xl bg-[#F6F8F8] p-4">
                <p className="font-title text-2xl font-semibold text-[#513D49]">{profile.contact.name}</p>
                <p className="text-xs font-medium text-[#5C4E57]">{profile.badgeSpecialty}</p>
                <p className="pt-1 text-xs font-semibold text-[#8A3D7D]">{profile.badgeCaption}</p>
              </div>
            </div>
            <BrandRhythmPills className="hidden shrink-0 sm:flex" />
          </div>
        </div>
      </section>

      {/* FRANJA DE CREDENCIALES CLÍNICAS */}
      <div className="border-b border-[#E2E7E7] bg-white">
        <div className="mx-auto grid max-w-6xl divide-y divide-[#E2E7E7] px-6 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8">
          {[
            { icon: ShieldCheck, title: 'Registro SIS Certificado', desc: 'Superintendencia de Salud de Chile' },
            { icon: Clock, title: 'Tiempos de escucha dedicados', desc: 'Evaluaciones sin apuro ni improvisaciones' },
            { icon: MapPin, title: 'Edificio Espacio Parque', desc: 'Vivar #1580, Oficina 203 · Calama' },
          ].map(({ icon: ItemIcon, title, desc }) => (
            <div key={title} className="flex items-center gap-3.5 py-5 sm:px-6 first:sm:pl-0 last:sm:pr-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F8EFF6] text-[#A14B92]">
                <ItemIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-bold text-[#513D49]">{title}</p>
                <p className="text-xs text-[#5C4E57]">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* PILARES CLÍNICOS NUMERADOS */}
      <section className="mx-auto max-w-6xl space-y-10 px-6 py-16 sm:px-8 sm:py-24">
        <div data-reveal className="max-w-3xl space-y-3">
          <p className="section-eyebrow">Abordaje especializado</p>
          <h2 className="font-title text-3xl font-semibold leading-tight text-[#513D49] text-balance sm:text-4xl">
            {profile.pillarsTitle}
          </h2>
          <p className="text-sm leading-8 text-[#5C4E57] sm:text-base">{profile.pillarsIntro}</p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {profile.pillars.map(([title, description], index) => (
            <article
              key={title}
              data-reveal="scale"
              data-tilt
              data-spotlight
              className="cado-hover-card cado-card-accent cado-spotlight-card material-card group overflow-hidden rounded-[2rem] p-7 sm:p-8"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F8EFF6] text-[#A14B92] transition-colors group-hover:bg-[#A14B92] group-hover:text-white">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-title text-3xl font-semibold text-[#B3BFBF]/70 transition-colors group-hover:text-[#A14B92]/45">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>
              <h3 className="mt-5 font-title text-2xl font-semibold text-[#513D49]">{title}</h3>
              <p className="mt-2.5 text-sm leading-7 text-[#5C4E57]">{description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* CÓMO ES TU PRIMERA EVALUACIÓN (Banda morada editorial 20%) */}
      <section className="cado-purple-band relative overflow-hidden px-6 py-16 text-white sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl space-y-8">
          <div data-reveal className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="space-y-3">
              <p className="section-eyebrow-light">Tu primera consulta</p>
              <h2 className="font-title text-3xl font-semibold text-white sm:text-4xl">
                Un proceso claro y respetuoso en 3 momentos
              </h2>
            </div>
            <p className="font-script text-2xl text-[#F8EFF6]">Sin prisas ni incertidumbre</p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              ['01', 'Escucha y antecedentes', 'Conversamos sobre el origen de tus molestias, tus horarios y tus expectativas antes de examinar.'],
              ['02', 'Evaluación clínica y digital', 'Revisamos cada detalle con instrumentos de precisión y te mostramos los hallazgos en lenguaje claro.'],
              ['03', 'Plan acordado contigo', 'Definimos juntos etapas, alternativas y pausas para que avances con total tranquilidad.'],
            ].map(([num, stepTitle, stepDesc]) => (
              <div
                key={num}
                data-reveal="scale"
                className="rounded-3xl border border-white/20 bg-white/10 p-6 backdrop-blur-sm transition hover:bg-white/15"
              >
                <div className="flex items-center justify-between">
                  <span className="font-title text-3xl font-bold text-[#F8EFF6]">{num}</span>
                  <DentalToothMark className="h-5 w-5 text-white/80" />
                </div>
                <h3 className="mt-4 font-title text-2xl font-semibold text-white">{stepTitle}</h3>
                <p className="mt-2 text-sm leading-7 text-white/90">{stepDesc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TECNOLOGÍA Y EQUIPO EN CALAMA */}
      <section className="border-y border-[#E2E7E7] bg-[#F6F8F8]/58 px-6 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
          <div data-reveal="clip" className="rounded-[2.2rem] border border-[#E2E7E7] bg-white p-3 shadow-lg">
            <Image
              src={profile.clinicImage}
              alt={profile.clinicImageAlt}
              width={1024}
              height={768}
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="aspect-[4/3] w-full rounded-[1.6rem] object-cover object-center"
            />
          </div>

          <div data-reveal className="space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E7E7] bg-white px-3.5 py-1 text-xs font-semibold text-[#8A3D7D] shadow-sm">
              <DentalToothMark className="h-3.5 w-3.5 text-[#A14B92]" />
              <span>Precisión clínica en CADO</span>
            </span>
            <h2 className="font-title text-3xl font-semibold leading-tight text-[#513D49] sm:text-4xl">
              {profile.technologyTitle}
            </h2>
            <p className="text-sm leading-8 text-[#5C4E57] sm:text-base">{profile.technology}</p>
            <ProfileChecklist items={profile.technologyChecks} />
            <div className="pt-2">
              <a
                className="cado-link-sweep text-sm"
                href={CLINIC.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MapPin className="h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
                <span>{CLINIC.address}</span>
                <span className="sr-only"> (abre en Google Maps)</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* CIERRE CON PASOS TES/SAV */}
      <section className="mx-auto max-w-6xl px-6 py-16 sm:px-8 sm:py-20">
        <div data-reveal className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="section-eyebrow">¿Prefieres conversar antes de acudir?</p>
            <h2 className="font-title text-3xl font-semibold text-[#513D49] sm:text-4xl">
              También puedes comenzar desde casa
            </h2>
          </div>
          <SavSteps />
        </div>
      </section>
    </div>
  );
}

function ProfileChecklist({ items }: { items: readonly string[] }) {
  return (
    <ul className="space-y-2.5 text-sm leading-6 text-[#513D49]">
      {items.map(item => (
        <li key={item} className="flex items-start gap-2.5">
          <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
