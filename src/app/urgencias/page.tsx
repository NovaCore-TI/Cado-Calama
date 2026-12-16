import { publicMetadata } from '@/lib/seo';
import { CLINIC, whatsappUrl } from '@/lib/clinic';
import { UrgencyContactLink } from '@/components/UrgencyContactLink';
import { ScrollReveal } from '@/components/ScrollReveal';
import { BrandRhythmPills } from '@/components/BrandPills';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  HeartHandshake,
  MapPin,
  MessageCircle,
  PhoneCall,
  ShieldAlert,
  Zap,
} from 'lucide-react';

export const metadata = publicMetadata({
  path: '/urgencias',
  absolute: true,
  title: 'Atención de Urgencias Dentales en Calama | CADO Odontología',
  description:
    'Guía de primeros auxilios y contacto rápido para dolor de muelas intenso, traumatismos dentales, flemones o sangrado en Calama.',
});

const emergencyProtocols = [
  {
    icon: Zap,
    title: 'Dolor dental agudo e insoportable (Pulpitis)',
    subtitle: 'Dolor punzante que empeora con el calor o al acostarse',
    steps: [
      'Mantén la cabeza elevada con dos almohadas para reducir la presión en la zona.',
      'Aplica frío local en la mejilla (paño con hielo 10 min por lado). Nunca apliques calor.',
      'No coloques aspirinas ni alcohol directamente sobre la encía o el diente: queman el tejido.',
      'Comunícate de inmediato con el doctor para coordinar atención o prescripción segura.',
    ],
    tag: 'Frecuente',
  },
  {
    icon: AlertTriangle,
    title: 'Diente desprendido por golpe (Avulsión)',
    subtitle: 'El tiempo es crítico: los primeros 60 minutos son determinantes',
    steps: [
      'Toma el diente únicamente por la corona (la parte blanca), nunca toques la raíz.',
      'Si está sucio, enjuágalo brevemente con leche o suero fisiológico (sin frotar).',
      'Si es un diente de leche, no lo vuelvas a colocar. Si no sabes si es de leche o permanente, consulta de inmediato con un odontólogo antes de intentar reinsertarlo.',
      'Si es permanente y puedes hacerlo suavemente, intenta colocarlo de nuevo. Si no entra con facilidad, consérvalo en leche mientras consigues atención.',
      'Acude de inmediato a consulta odontológica urgente.',
    ],
    tag: 'Crítico (< 60 min)',
  },
  {
    icon: HeartHandshake,
    title: 'Sangrado continuo tras una extracción',
    subtitle: 'Pequeñas filtraciones son normales las primeras horas',
    steps: [
      'Coloca una gasa estéril doblada sobre el sitio y muerde con presión suave y firme durante 30 a 45 minutos seguidos.',
      'No escupas ni hagas buches de agua: la succión desprende el coágulo y reactiva el sangrado.',
      'Mantente en reposo sentado, sin realizar esfuerzos físicos ni inclinarte hacia adelante.',
      'Si tras 2 horas de compresión el sangrado no disminuye, avísanos de inmediato.',
    ],
    tag: 'Postquirúrgico',
  },
];

export default function UrgenciasPage() {
  return (
    <div id="cado-urgencias" className="cado-dental-canvas min-h-screen text-[#513D49]">
      <ScrollReveal rootId="cado-urgencias" />

      {/* SECCIÓN HERO DE ACCIÓN INMEDIATA (Armonizada con CADO + acento clínico) */}
      <section className="relative overflow-hidden border-b border-[#E2E7E7] bg-gradient-to-b from-[#FFF7F7] via-white to-[#F6F8F8] px-6 py-14 sm:px-8 sm:py-20">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#9F2135]/[0.07] blur-3xl"
          aria-hidden="true"
        />
        <div className="relative mx-auto flex max-w-5xl items-center justify-between gap-8">
          <div className="max-w-3xl space-y-6">
            <div className="cado-hero-stagger-1 inline-flex items-center gap-2 rounded-full border border-red-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#9F2135] shadow-sm">
              <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500/60 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-600" />
              </span>
              <span>Asistencia Rápida y Triage de Urgencias · Calama</span>
            </div>

            <h1 className="cado-hero-stagger-2 font-title text-4xl font-semibold leading-[1.08] tracking-[-0.015em] text-[#513D49] text-balance sm:text-5xl lg:text-6xl">
              ¿Dolor intenso o un{' '}
              <span className="relative inline-block">
                <em className="font-[family-name:var(--font-cormorant)] italic font-semibold text-[#9F2135]">
                  imprevisto dental
                </em>
                <svg
                  viewBox="0 0 280 14"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1.5 left-0 h-3 w-full text-[#9F2135]/50"
                >
                  <path
                    d="M3 10.5C68 3.5 186 2.5 277 9.5"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    className="cado-brush-draw"
                  />
                </svg>
              </span>{' '}
              hoy?
            </h1>

            <p className="cado-hero-stagger-3 max-w-2xl text-base leading-8 text-[#5C4E57] sm:text-lg">
              Si presentas dolor agudo, hinchazón facial o un diente golpeado, comunícate con nosotros para coordinar la evaluación más oportuna en Calama o sigue las pautas de primeros auxilios mientras nos contactas.
            </p>

            {/* BOTONES DE UN TOQUE */}
            <div className="cado-hero-stagger-4 flex flex-wrap gap-3.5 pt-2">
              <UrgencyContactLink
                channel="telefono"
                href={`tel:+${CLINIC.phones[0].number}`}
                className="material-button bg-[#9F2135] px-7 text-sm font-bold text-white shadow-md transition hover:bg-[#821829] active:scale-[0.98]"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                <span>Llamar al {CLINIC.phones[0].name} ({CLINIC.phones[0].display})</span>
              </UrgencyContactLink>

              <UrgencyContactLink
                channel="whatsapp"
                href={whatsappUrl('Hola Dr. Javier Beiza, le escribo desde la sección de Urgencias de CADO Calama. Presento una molestia dental aguda y necesito consultar disponibilidad.')}
                target="_blank"
                rel="noopener noreferrer"
                className="material-button border border-red-200 bg-white px-6 text-sm font-semibold text-[#9F2135] shadow-sm transition hover:border-[#9F2135] hover:bg-red-50"
              >
                <MessageCircle className="h-4 w-4 text-[#9F2135]" aria-hidden="true" />
                <span>WhatsApp Prioritario Urgencias</span>
              </UrgencyContactLink>
            </div>

            <p className="text-xs leading-6 text-[#5C4E57]">
              * CADO no es un servicio de guardia hospitalaria permanente 24/7. Si no logras comunicarte de inmediato en horario inhábil y presentas riesgo vital, consulta los canales de salud pública indicados más abajo.
            </p>
          </div>
          <BrandRhythmPills className="hidden shrink-0 lg:flex" />
        </div>
      </section>

      {/* SECCIÓN TRIAGE Y PRIMEROS AUXILIOS */}
      <section className="mx-auto max-w-5xl space-y-12 px-6 py-16 sm:px-8 sm:py-20">
        <div data-reveal className="space-y-3">
          <p className="section-eyebrow">Triage Odontológico</p>
          <h2 className="font-title text-3xl font-semibold text-[#513D49] sm:text-4xl text-balance">
            ¿Qué debes hacer mientras logras atención clínica?
          </h2>
          <p className="max-w-2xl text-sm leading-7 text-[#5C4E57] sm:text-base">
            Estas recomendaciones te permitirán proteger tu pieza dental y evitar complicaciones mientras te trasladas o conversas con el doctor.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {emergencyProtocols.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                data-reveal="scale"
                data-tilt
                data-spotlight
                className="cado-hover-card cado-card-accent cado-spotlight-card material-card flex flex-col justify-between overflow-hidden rounded-[2rem] p-6 sm:p-7"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F8EFF6] text-[#A14B92]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-[#F8EFF6] px-3 py-1 text-[11px] font-bold text-[#8A3D7D]">
                      0{idx + 1} · {item.tag}
                    </span>
                  </div>

                  <h3 className="mt-5 font-title text-2xl font-semibold leading-snug text-[#513D49]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-5 text-[#5C4E57]">
                    {item.subtitle}
                  </p>

                  <ol className="mt-5 space-y-2.5 border-t border-[#E2E7E7] pt-4 text-xs leading-relaxed text-[#513D49]">
                    {item.steps.map((st, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F8EFF6] text-[10px] font-bold text-[#8A3D7D]">
                          {i + 1}
                        </span>
                        <span>{st}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            );
          })}
        </div>

        {/* ALERTA DE BANDERA ROJA (HOSPITAL / SAMU) */}
        <div
          data-reveal
          className="space-y-4 rounded-[2rem] border-2 border-[#9F2135]/25 bg-[#FFF5F6] p-6 sm:p-8"
        >
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#9F2135] text-white shadow-sm">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="space-y-2.5">
              <h3 className="font-title text-2xl font-semibold text-[#6E1221] sm:text-3xl">
                Señales de alarma que requieren acudir a un Servicio de Urgencia Hospitalaria
              </h3>
              <p className="text-sm leading-7 text-[#7A192A]">
                Si la hinchazón facial compromete la apertura ocular, dificulta tragar o respirar, o si va acompañada de fiebre alta y decaimiento severo, <strong>no esperes una cita ambulatoria</strong>.
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs font-semibold text-[#6E1221]">
                <span>• Hospital de Calama Dr. Carlos Cisternas (Urgencias 24/7)</span>
                <span>• SAMU Emergencias Vitales: <a href="tel:131" className="font-bold underline">131</a></span>
                <span>• Salud Responde MINSAL: <a href="tel:6003607777" className="font-bold underline">600 360 7777</a></span>
              </div>
            </div>
          </div>
        </div>

        {/* UBICACIÓN CLÍNICA CADO */}
        <div
          data-reveal
          className="material-card-tonal flex flex-col gap-5 rounded-[2rem] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8"
        >
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F8EFF6] text-[#A14B92]">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <strong className="block font-title text-xl font-semibold text-[#513D49]">
                CADO Odontología en Calama
              </strong>
              <p className="mt-1 text-xs leading-6 text-[#5C4E57]">
                {CLINIC.address}. Coordinación previa de box por llamada o WhatsApp.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/recursos"
              className="btn-cado-secondary material-button text-xs font-semibold"
            >
              <span>Descargar guías clínicas PDF</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/agendar"
              className="btn-cado-primary material-button text-xs font-semibold"
            >
              <span>Orientación virtual programada</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
