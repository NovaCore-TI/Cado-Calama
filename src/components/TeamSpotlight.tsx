'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Award, CheckCircle2, Quote, ShieldCheck } from 'lucide-react';
import { CLINIC, JAVIER_PROFILE, TES_URL, whatsappUrl } from '@/lib/clinic';
import { BrandShieldMotif } from '@/components/BrandPills';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';
import { AnimatedMetric } from '@/components/AnimatedMetric';

interface Specialist {
  id: 'javier' | 'juan' | 'oscar';
  name: string;
  shortName: string;
  initials: string;
  role: string;
  badge: string;
  quote: string;
  summary: string;
  highlights: readonly string[];
  areas: readonly string[];
  profileHref: string;
  phoneIndex: 0 | 1 | 2;
  photo: string | null;
  photoAlt: string;
  whatsappMessage: string;
}

const specialists: readonly Specialist[] = [
  {
    id: 'javier',
    name: 'Dr. Javier Beiza Ayala',
    shortName: 'Dr. Javier Beiza',
    initials: 'JB',
    role: 'Cirujano Dentista · Atención sin juicios',
    badge: 'Urgencias, Exodoncias y Miedo Dental',
    quote: 'Más que dientes, cuidamos personas a su propio ritmo.',
    summary:
      'Referente en Calama en atención sin juicios para pacientes que sienten temor o ansiedad dental, además de resolución oportuna de urgencias y exodoncias con acompañamiento cercano.',
    highlights: [
      'Creador del flujo Encuesta TES + Sesión de Acercamiento Virtual (SAV)',
      'Pacto de la Mano Levantada y citas extendidas sin apuros',
      'Atención prioritaria de urgencias dentales agudas en Calama',
    ],
    areas: ['Miedo y ansiedad dental', 'Urgencias hoy', 'Exodoncias'],
    profileHref: JAVIER_PROFILE,
    phoneIndex: 0,
    photo: '/brand/diagnostico-digital-cado-calama.webp',
    photoAlt: 'El Dr. Javier Beiza explica un diagnóstico dental digital 3D en pantalla a un paciente en CADO Calama',
    whatsappMessage:
      'Hola Dr. Javier Beiza, conocí su enfoque en la web de CADO Calama y me gustaría hacer una consulta para coordinar una evaluación.',
  },
  {
    id: 'juan',
    name: 'Dr. Juan Cruz Mandiola',
    shortName: 'Dr. Juan Cruz Mandiola',
    initials: 'JC',
    role: 'Especialista en TTM y Dolor Orofacial · Registro SIS',
    badge: 'Articulación ATM, Bruxismo y Dolor Facial',
    quote: 'Un diagnóstico certero devuelve el equilibrio y el descanso.',
    summary:
      'Dedicado al diagnóstico diferencial del dolor mandibular, muscular, articular y cefaleas tensionales, mediante terapias conservadoras basadas en evidencia científica.',
    highlights: [
      'Especialista certificado inscrito en la Superintendencia de Salud (SIS)',
      'Evaluación estandarizada de articulación temporomandibular (ATM)',
      'Planos oclusales a medida y manejo de bruxismo por estrés o turnos',
    ],
    areas: ['Trastornos TTM', 'Bruxismo', 'Dolor orofacial'],
    profileHref: '/equipo/dr-juan-cruz-mandiola',
    phoneIndex: 1,
    photo: null,
    photoAlt: 'Dr. Juan Cruz Mandiola, Especialista en TTM y Dolor Orofacial en CADO Calama',
    whatsappMessage:
      'Hola Dr. Juan Cruz Mandiola, vi su especialidad en TTM y Dolor Orofacial en la web de CADO Calama y quisiera consultar por una evaluación.',
  },
  {
    id: 'oscar',
    name: 'Dr. Óscar Albanés Hidalgo',
    shortName: 'Dr. Óscar Albanés',
    initials: 'OA',
    role: 'Especialista en Endodoncia · Registro SIS',
    badge: 'Endodoncia y Preservación Dental',
    quote: 'Precisión moderna para aliviar el dolor y salvar tu diente natural.',
    summary:
      'Enfocado en eliminar infecciones profundas y dolor pulpar severo utilizando instrumentación rotatoria mecanizada y localizadores apicales electrónicos de alta precisión.',
    highlights: [
      'Especialista certificado en Endodoncia en el Registro SIS',
      'Sistemas rotatorios modernos y medición electrónica milimétrica',
      'Enfoque conservador orientado a evitar extracciones innecesarias',
    ],
    areas: ['Tratamiento de conducto', 'Pulpitis aguda', 'Preservación dental'],
    profileHref: '/equipo/dr-oscar-albanes-hidalgo',
    phoneIndex: 2,
    photo: null,
    photoAlt: 'Dr. Óscar Albanés Hidalgo, Especialista en Endodoncia en CADO Calama',
    whatsappMessage:
      'Hola Dr. Óscar Albanés, vi su especialidad en Endodoncia en la web de CADO Calama y me gustaría consultar por una evaluación.',
  },
];

export function TeamSpotlight() {
  const [selectedId, setSelectedId] = useState<Specialist['id']>('javier');
  const active = specialists.find((doc) => doc.id === selectedId) ?? specialists[0];
  const phone = CLINIC.phones[active.phoneIndex];
  const tabListRef = useRef<HTMLDivElement>(null);
  const [docLens, setDocLens] = useState<{ left: number; top: number; width: number; height: number; ready: boolean }>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
  });

  const syncDocLens = useCallback(() => {
    const container = tabListRef.current;
    if (!container) return;
    const activeTab = container.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!activeTab) return;
    const cRect = container.getBoundingClientRect();
    const tRect = activeTab.getBoundingClientRect();
    if (tRect.width <= 0) return;
    setDocLens({
      left: tRect.left - cRect.left,
      top: tRect.top - cRect.top,
      width: tRect.width,
      height: tRect.height,
      ready: true,
    });
  }, []);

  useEffect(() => {
    syncDocLens();
    window.addEventListener('resize', syncDocLens, { passive: true });
    return () => window.removeEventListener('resize', syncDocLens);
  }, [selectedId, syncDocLens]);

  return (
    <section aria-labelledby="team-spotlight-heading" className="mx-auto max-w-7xl px-6 py-20 sm:px-8 sm:py-24">
      {/* Cabecera + Métricas animadas */}
      <div className="mb-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
        <div data-reveal className="space-y-4">
          <p className="section-eyebrow">Nuestro equipo clínico en Calama</p>
          <h2
            id="team-spotlight-heading"
            className="font-title text-4xl font-semibold leading-[1.08] tracking-[-0.015em] text-[#513D49] text-balance sm:text-5xl"
          >
            Tres especialistas unidos para resolver tu dolor{' '}
            <em className="font-[family-name:var(--font-cormorant)] italic font-semibold text-[#A14B92]">
              con criterio y calidez
            </em>
          </h2>
          <p className="max-w-2xl text-sm leading-8 text-[#5C4E57] sm:text-base">
            En CADO no dependes de improvisaciones: cada caso se coordina entre urgencias, acompañamiento sin miedo, endodoncia y dolor orofacial en Edificio Espacio Parque.
          </p>
        </div>

        <div
          data-reveal="scale"
          className="cado-liquid-glass grid grid-cols-3 gap-3 rounded-[2rem] p-5"
        >
          <div className="text-center sm:text-left">
            <AnimatedMetric
              value={3}
              className="block font-title text-4xl font-semibold leading-none text-[#A14B92] sm:text-5xl"
            />
            <span className="mt-2 block text-[11px] font-medium leading-4 text-[#5C4E57]">
              Profesionales Registro SIS
            </span>
          </div>
          <div className="border-l border-[#E2E7E7] pl-3 text-center sm:pl-4 sm:text-left">
            <AnimatedMetric
              value={4}
              className="block font-title text-4xl font-semibold leading-none text-[#A14B92] sm:text-5xl"
            />
            <span className="mt-2 block text-[11px] font-medium leading-4 text-[#5C4E57]">
              Áreas clínicas del dolor
            </span>
          </div>
          <div className="border-l border-[#E2E7E7] pl-3 text-center sm:pl-4 sm:text-left">
            <AnimatedMetric
              value={15}
              suffix="m"
              className="block font-title text-4xl font-semibold leading-none text-[#A14B92] sm:text-5xl"
            />
            <span className="mt-2 block text-[11px] font-medium leading-4 text-[#5C4E57]">
              SAV previa · Dr. Javier Beiza
            </span>
          </div>
        </div>
      </div>

      {/* Selector de especialistas con lente Liquid Glass deslizante */}
      <div
        ref={tabListRef}
        role="tablist"
        aria-label="Seleccionar especialista de CADO"
        className="cado-liquid-capsule relative mb-7 grid gap-2.5 rounded-[1.85rem] p-2 sm:grid-cols-3"
      >
        <span
          aria-hidden="true"
          className="cado-liquid-lens-plum left-0 top-0 z-0"
          style={{
            transform: `translate3d(${docLens.left}px, ${docLens.top}px, 0)`,
            width: `${docLens.width}px`,
            height: `${docLens.height}px`,
            opacity: docLens.ready ? 1 : 0,
          }}
        />
        {specialists.map((doc) => {
          const isSelected = doc.id === active.id;
          return (
            <button
              key={doc.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`doctor-panel-${doc.id}`}
              id={`doctor-tab-${doc.id}`}
              onClick={() => setSelectedId(doc.id)}
              className={`group relative z-10 flex items-center gap-3.5 rounded-3xl p-4 text-left transition-colors duration-300 ${
                isSelected
                  ? `${docLens.ready ? '' : 'bg-[#513D49] shadow-lg'} text-white`
                  : 'text-[#513D49] hover:bg-white/65'
              }`}
            >
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-title text-xl font-bold transition-colors ${
                  isSelected
                    ? 'bg-[#A14B92] text-white'
                    : 'bg-[#F8EFF6] text-[#8A3D7D] group-hover:bg-[#A14B92] group-hover:text-white'
                }`}
              >
                {doc.initials}
              </span>
              <div className="min-w-0 flex-1">
                <strong className="block truncate text-sm font-bold">{doc.shortName}</strong>
                <span
                  className={`mt-0.5 block truncate text-[11px] font-medium ${
                    isSelected ? 'text-[#F8EFF6]/90' : 'text-[#8A3D7D]'
                  }`}
                >
                  {doc.badge}
                </span>
              </div>
              <ArrowRight
                className={`h-4 w-4 shrink-0 transition-transform ${
                  isSelected ? 'translate-x-0.5 text-[#F8EFF6]' : 'text-[#B3BFBF] group-hover:translate-x-0.5 group-hover:text-[#A14B92]'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      {/* Ficha editorial destacada del profesional seleccionado */}
      <div
        key={active.id}
        role="tabpanel"
        id={`doctor-panel-${active.id}`}
        aria-labelledby={`doctor-tab-${active.id}`}
        data-spotlight
        className="cado-flow-enter cado-spotlight-card material-card grid overflow-hidden rounded-[2.5rem] bg-white lg:grid-cols-[0.92fr_1.08fr]"
      >
        {/* Columna visual (foto real 16:9 sin recortes o medallón arquitectónico) */}
        <div className="relative flex flex-col justify-between overflow-hidden border-b border-[#E2E7E7] bg-[#F6F8F8] lg:border-b-0 lg:border-r">
          {active.photo ? (
            <div className="cado-dental-pattern flex h-full flex-col justify-between gap-4 bg-gradient-to-br from-[#F8EFF6]/65 via-white to-[#F6F8F8] p-5 sm:p-6">
              <div className="overflow-hidden rounded-[1.7rem] border border-white/80 bg-white shadow-[0_18px_40px_-24px_rgba(81,61,73,0.35)]">
                <Image
                  src={active.photo}
                  alt={active.photoAlt}
                  width={1024}
                  height={576}
                  sizes="(max-width: 1024px) 100vw, 44vw"
                  className="aspect-[16/9] w-full object-cover object-center"
                />
              </div>
              <div className="cado-liquid-glass-plum rounded-2xl p-4 text-white">
                <div className="flex items-start gap-2.5">
                  <Quote className="mt-0.5 h-4 w-4 shrink-0 text-[#F8EFF6]" aria-hidden="true" />
                  <p className="font-script text-xl leading-snug text-[#F8EFF6]">{active.quote}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="cado-dental-pattern relative flex h-full min-h-[300px] flex-col items-center justify-center bg-gradient-to-br from-[#F8EFF6] via-white to-[#F6F8F8] p-8 text-center sm:min-h-[360px]">
              <div className="absolute right-5 top-5 opacity-85" aria-hidden="true">
                <BrandShieldMotif className="h-10 w-10" />
              </div>
              <div className="relative flex h-36 w-36 items-center justify-center">
                <span
                  className="cado-orbit-slow pointer-events-none absolute inset-0 rounded-full border border-dashed border-[#A14B92]/45"
                  aria-hidden="true"
                />
                <span className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#A14B92]/25 bg-white font-title text-5xl font-semibold text-[#513D49] shadow-[0_18px_40px_-18px_rgba(161,75,146,0.45)]">
                  {active.initials}
                </span>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#E2E7E7] bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-[#8A3D7D] shadow-xs">
                <ShieldCheck className="h-4 w-4 text-[#A14B92]" aria-hidden="true" />
                <span>Especialista Certificado · Registro SIS</span>
              </span>
              <p className="mt-4 max-w-xs font-script text-2xl leading-snug text-[#A14B92]">
                «{active.quote}»
              </p>
            </div>
          )}
        </div>

        {/* Columna de trayectoria y acciones directas */}
        <div className="flex flex-col justify-between p-7 sm:p-10">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8EFF6] px-3.5 py-1.5 text-xs font-bold text-[#8A3D7D]">
                <Award className="h-3.5 w-3.5 text-[#A14B92]" aria-hidden="true" />
                <span>{active.badge}</span>
              </span>
              <span className="text-xs font-medium text-[#5C4E57]">CADO Calama</span>
            </div>

            <div>
              <h3 className="font-title text-3xl font-semibold leading-tight text-[#513D49] sm:text-4xl">
                {active.name}
              </h3>
              <p className="mt-1 text-xs font-semibold text-[#8A3D7D] sm:text-sm">{active.role}</p>
              <p className="mt-3 text-sm leading-7 text-[#5C4E57] sm:text-base">{active.summary}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              {active.areas.map((area) => (
                <span
                  key={area}
                  className="rounded-full border border-[#E2E7E7] bg-[#F6F8F8] px-3 py-1 text-xs font-semibold text-[#513D49]"
                >
                  {area}
                </span>
              ))}
            </div>

            <ul className="space-y-2.5 border-t border-[#E2E7E7] pt-5 text-sm leading-6 text-[#513D49]">
              {active.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[#E2E7E7] pt-6">
            <Link href={active.profileHref} className="btn-cado-primary material-button text-xs font-semibold sm:text-sm">
              <span>Ver perfil completo</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={whatsappUrl(active.whatsappMessage, phone.number)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-cado-secondary material-button text-xs font-semibold sm:text-sm"
            >
              <WhatsAppIcon className="h-4 w-4 text-emerald-700" />
              <span>WhatsApp · {phone.display}</span>
            </a>
            {active.id === 'javier' && (
              <Link href={TES_URL} className="cado-link-sweep ml-auto text-xs">
                <span>Ir a Encuesta TES</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <Link href="/equipo" className="cado-link-sweep text-sm">
          <span>Ver los 3 perfiles completos del equipo CADO</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
