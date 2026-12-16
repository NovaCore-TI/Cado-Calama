import { publicMetadata } from '@/lib/seo';
import Image from 'next/image';
import { CLINIC, TES_URL, SAV_URL, whatsappUrl } from '@/lib/clinic';
import { SavSteps } from '@/components/SavSteps';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';
import { BrandRhythmPills, DentalToothMark } from '@/components/BrandPills';
import { ScrollReveal } from '@/components/ScrollReveal';
import { SITE_URL, serializeStructuredData } from '@/lib/site';
import { dentistStructuredData } from '@/lib/structured-data';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  Facebook,
  HeartHandshake,
  Instagram,
  Mail,
  MapPin,
  ShieldCheck,
} from 'lucide-react';

export const metadata = publicMetadata({
  path: '/equipo/dr-javier-beiza',
  title: 'Dr. Javier Beiza | Dentista para Pacientes con Miedo en Calama',
  absolute: true,
  description:
    'Atención odontológica cercana, sin juicios y a tu ritmo en Calama. Videollamada previa de 15 min (SAV), cuestionario TES y más de 13 años de experiencia clínica.',
});

const clinicalPillars = [
  {
    icon: HeartHandshake,
    title: 'Escucha activa sin reproches ni juicios',
    description:
      'Si llevas años sin consultar por miedo, vergüenza o malas experiencias pasadas, aquí no recibirás reprimendas ni culpas. Tu historia es bienvenida y conversamos primero para entender tus tiempos.',
  },
  {
    icon: ShieldCheck,
    title: 'El «Pacto de la Mano Levantada»',
    description:
      'Tú tienes el control absoluto durante toda la atención. Con una simple señal de tu mano nos detenemos al instante para descansar la mandíbula, respirar o resolver cualquier duda antes de continuar.',
  },
  {
    icon: Cpu,
    title: 'Tecnología digital y precisión CAD/CAM',
    description:
      'Planificación digital y escaneo 3D para evitar pastas molestas que provocan náuseas. Procedimientos más breves, predecibles y conservadores.',
  },
  {
    icon: Clock,
    title: 'Citas extendidas y horarios adaptados a Calama',
    description:
      'Privilegiamos la calidad sobre el volumen con sesiones largas y sin apuros. Horarios vespertinos coordinados pensando en los turnos laborales y faenas de la región.',
  },
];

const credentials = [
  'Cirujano Dentista titulado en Chile (Reg. SIS)',
  'Más de 13 años de trayectoria en urgencias complejas y exodoncias atraumáticas',
  'Enfoque clínico en Odontología Restauradora y Conservadora',
  'Protocolo TES: atención personalizada para pacientes con miedo o fobia dental',
];

export default function JavierPage() {
  return (
    <div id="doctor-javier" className="cado-dental-canvas text-[#513D49]">
      <ScrollReveal rootId="doctor-javier" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeStructuredData(
            dentistStructuredData('dr-javier-beiza', {
              description: 'Más de 13 años de trayectoria clínica. Atención a pacientes con miedo dental, urgencias y exodoncias en Calama.',
              image: `${SITE_URL}/brand/atencion-miedo-cado-calama.webp`,
              knowsAbout: ['Urgencias dentales', 'Exodoncia', 'Atención de pacientes con miedo dental'],
              sameAs: ['https://web.facebook.com/profile.php?id=61576124521775'],
            }),
          ),
        }}
      />

      {/* SECCIÓN HERO: PERFIL DEL PROFESIONAL */}
      <section className="relative overflow-hidden border-b border-[#E2E7E7] bg-[#F6F8F8]/62 px-6 py-16 sm:px-8 sm:py-24">
        <div
          className="cado-aura pointer-events-none absolute -right-24 top-0 h-96 w-96 rounded-full bg-[#A14B92]/12 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="cado-hero-stagger-1 inline-flex items-center gap-2 rounded-full border border-[#E2E7E7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#513D49] shadow-sm">
              <Award className="h-3.5 w-3.5 text-[#A14B92]" aria-hidden="true" />
              <span>CADO Odontología · Atención con Acompañamiento Emocional en Calama</span>
            </div>

            <h1 className="cado-hero-stagger-2 font-title text-4xl font-semibold leading-[1.08] tracking-[-0.015em] text-[#513D49] text-balance sm:text-5xl lg:text-6xl">
              Transformamos el miedo dental en{' '}
              <span className="relative inline-block">
                <em className="font-[family-name:var(--font-cormorant)] italic font-semibold text-[#A14B92]">
                  confianza
                </em>
                <svg
                  viewBox="0 0 220 14"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1.5 left-0 h-3 w-full text-[#A14B92]/60"
                >
                  <path
                    d="M3 10.5C58 3.5 148 2.5 217 9.5"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    className="cado-brush-draw"
                  />
                </svg>
              </span>
            </h1>

            <p className="cado-hero-stagger-3 max-w-xl text-base leading-8 text-[#5C4E57] sm:text-lg">
              Más que dientes, cuido personas. Transformo el miedo dental en confianza, acompañándote con paciencia, sin juicios y a tu propio ritmo para que vuelvas a sonreír con total tranquilidad. Cuento con más de 13 años de trayectoria clínica resolviendo exodoncias, diagnosticando y solucionando urgencias en Calama. Diseñamos este espacio para que recuperes tu salud oral a tu paso, con el control siempre en tus manos.
            </p>

            <div className="cado-hero-stagger-4 flex flex-wrap items-center gap-3 pt-1">
              <Link href={TES_URL} data-magnetic className="btn-cado-primary material-button text-sm font-semibold">
                <Calendar className="h-4 w-4" aria-hidden="true" />
                <span>1. Diseñar mi atención en Encuesta TES</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <Link href={SAV_URL} data-magnetic className="btn-cado-secondary material-button text-sm font-semibold">
                2. Agendar SAV (Videollamada de 15 min)
              </Link>
            </div>

            <div className="space-y-3 border-t border-[#E2E7E7] pt-5">
              <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#8A3D7D]">
                Contacto y redes del Dr. Beiza
              </h2>
              <div className="flex flex-wrap gap-2">
                <a
                  href={whatsappUrl('Hola Dr. Javier Beiza, vi su perfil en la web de CADO Calama y me gustaría hacerle una consulta antes de agendar mi atención.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-cado-secondary material-button text-sm font-semibold"
                >
                  <WhatsAppIcon className="h-4 w-4 shrink-0 text-emerald-700" />
                  WhatsApp<span className="sr-only"> del Dr. Javier Beiza (abre otra pestaña)</span>
                </a>
                <a
                  href="https://instagram.com/drjavierbeiza"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-cado-secondary material-button text-sm font-semibold"
                >
                  <Instagram className="h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
                  Instagram<span className="sr-only"> del Dr. Javier Beiza (abre otra pestaña)</span>
                </a>
                <a
                  href="https://web.facebook.com/profile.php?id=61576124521775"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-cado-secondary material-button text-sm font-semibold"
                >
                  <Facebook className="h-4 w-4 shrink-0 text-[#513D49]" aria-hidden="true" />
                  Facebook<span className="sr-only"> del Dr. Javier Beiza (abre otra pestaña)</span>
                </a>
              </div>
              <a
                href={`mailto:${CLINIC.email}`}
                className="cado-link-sweep min-h-6 break-all text-sm"
              >
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{CLINIC.email}</span>
              </a>
            </div>

            <div className="flex items-start gap-2 text-xs text-[#5C4E57]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
              <span>Registro de Prestadores Individuales de Salud (Superintendencia de Salud) · Citas extendidas sin prisas · Pacto de la mano levantada</span>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="relative flex-1 pb-12 sm:pb-10">
              <div
                data-parallax="14"
                className="rounded-[2.4rem] border border-[#E2E7E7] bg-white p-3 shadow-[0_24px_60px_-28px_rgba(81,61,73,0.24)]"
              >
                <div className="overflow-hidden rounded-[1.8rem]">
                  <Image
                    src="/brand/atencion-miedo-cado-calama.webp"
                    alt="El Dr. Javier Beiza conversa con cercanía y sin juicios con una paciente en CADO Calama"
                    width={1024}
                    height={576}
                    sizes="(max-width: 1024px) 100vw, 48vw"
                    priority
                    className="cado-hero-photo aspect-[16/9] w-full object-cover object-center transition-transform duration-500 hover:scale-[1.02]"
                  />
                </div>
              </div>
              <div
                data-parallax="-10"
                className="cado-hero-note cado-float-slow cado-liquid-glass absolute -bottom-2 left-5 right-5 rounded-2xl p-4 sm:left-auto sm:right-5 sm:max-w-xs"
              >
                <strong className="block font-title text-xl font-semibold text-[#513D49]">
                  Dr. Javier Beiza Ayala
                </strong>
                <p className="mt-0.5 text-xs text-[#5C4E57]">
                  Cirujano dentista · Urgencias, exodoncias y fobia al dentista
                </p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#F8EFF6] px-2.5 py-0.5 text-[11px] font-semibold text-[#8A3D7D]">
                  <CheckCircle2 className="h-3 w-3 text-[#A14B92]" aria-hidden="true" />
                  Atención presencial en Calama
                </span>
              </div>
            </div>
            <BrandRhythmPills className="hidden shrink-0 sm:flex" />
          </div>
        </div>
      </section>

      {/* SECCIÓN FILOSOFÍA Y PILARES */}
      <section className="mx-auto max-w-6xl px-6 py-20 sm:px-8 sm:py-24">
        <div data-reveal className="max-w-2xl space-y-3">
          <p className="section-eyebrow">Nuestra forma de atender</p>
          <h2 className="font-title text-3xl font-semibold text-[#513D49] sm:text-4xl text-balance">
            Una experiencia odontológica donde tú mantienes el control
          </h2>
          <p className="text-sm leading-8 text-[#5C4E57] sm:text-base">
            Sabemos que visitar al dentista puede generar tensión si viviste malas experiencias. Por eso diseñamos cada paso —desde la videollamada previa desde tu hogar hasta la atención en box— para eliminar la incertidumbre y darte tranquilidad.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {clinicalPillars.map((pillar, index) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                data-reveal="scale"
                data-tilt
                data-spotlight
                className="cado-hover-card cado-card-accent cado-spotlight-card material-card group overflow-hidden rounded-[2rem] p-7 sm:p-8"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8EFF6] text-[#A14B92] transition-colors group-hover:bg-[#A14B92] group-hover:text-white">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="font-title text-3xl font-semibold text-[#B3BFBF]/70 transition-colors group-hover:text-[#A14B92]/45">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="mt-5 font-title text-2xl font-semibold text-[#513D49]">
                  {pillar.title}
                </h3>
                <p className="mt-2.5 text-sm leading-7 text-[#5C4E57]">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECCIÓN TECNOLOGÍA DIGITAL Y BOX */}
      <section className="border-y border-[#E2E7E7] bg-[#F6F8F8]/58 px-6 py-20 sm:px-8">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
          <div data-reveal="clip" className="relative order-2 rounded-[2.2rem] border border-[#E2E7E7] bg-white p-3 shadow-lg lg:order-1">
            <Image
              src="/brand/diagnostico-digital-cado-calama.webp"
              alt="El Dr. Javier Beiza explica un diagnóstico dental digital 3D CAD/CAM a un paciente en CADO Calama"
              width={1024}
              height={576}
              sizes="(max-width: 1024px) 100vw, 48vw"
              className="aspect-[16/9] w-full rounded-[1.6rem] object-cover object-center"
            />
          </div>

          <div data-reveal className="order-1 space-y-5 lg:order-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E7E7] bg-white px-3.5 py-1 text-xs font-semibold text-[#8A3D7D] shadow-sm">
              <DentalToothMark className="h-3.5 w-3.5 text-[#A14B92]" />
              Odontología de Precisión
            </span>
            <h2 className="font-title text-3xl font-semibold text-[#513D49] sm:text-4xl text-balance">
              Tecnología que cuida tu tiempo y reduce la incomodidad
            </h2>
            <p className="text-sm leading-8 text-[#5C4E57] sm:text-base">
              Trabajamos con flujos digitales y equipamiento CAD/CAM para tomar registros sin pastas desagradables en la boca y diseñar piezas de ajuste milimétrico. Menos tiempo sentado, menor manipulación y resultados duraderos.
            </p>

            <ul className="space-y-2.5 pt-2 text-sm text-[#513D49]">
              {credentials.map((cred) => (
                <li key={cred} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
                  <span>{cred}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* UBICACIÓN Y HORARIOS */}
      <section className="mx-auto max-w-6xl px-6 py-20 sm:px-8">
        <div data-reveal className="material-card-tonal rounded-[2.4rem] p-7 sm:p-11">
          <div className="grid gap-8 lg:grid-cols-[1fr_1.15fr] lg:items-center">
            <div className="space-y-4">
              <span className="section-eyebrow">Visítanos en Calama</span>
              <h2 className="font-title text-3xl font-semibold text-[#513D49] sm:text-4xl">
                Edificio Espacio Parque, Calama
              </h2>
              <p className="text-sm leading-7 text-[#5C4E57]">
                Nuestra consulta presencial se ubica en <strong>Vivar #1580, oficina 203</strong>, en pleno centro de Calama con estacionamiento y locomoción cercana.
              </p>
              <div className="flex flex-col gap-2.5 pt-2 text-xs text-[#513D49]">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
                  <a href={CLINIC.directionsUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-[#8A3D7D] underline underline-offset-4">
                    {CLINIC.address} · Ver en Google Maps
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
                  <span>Orientaciones virtuales vespertinas de 15 min · Consultas presenciales coordinadas</span>
                </div>
              </div>
            </div>

            <SavSteps />
          </div>
        </div>
      </section>
    </div>
  );
}
