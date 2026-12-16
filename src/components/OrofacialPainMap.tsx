'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import { JAVIER_PROFILE, TES_URL } from '@/lib/clinic';
import { DentalToothMark } from '@/components/BrandPills';

type ZoneId = 'sienes' | 'atm' | 'dental' | 'confort';

interface PainZone {
  id: ZoneId;
  shortLabel: string;
  tag: string;
  title: string;
  specialist: string;
  specialistHref: string;
  areaHref: string;
  areaLabel: string;
  offersTes?: boolean;
  summary: string;
  signals: string[];
  cx: number;
  cy: number;
  labelX: number;
  labelY: number;
}

const painZones: readonly PainZone[] = [
  {
    id: 'sienes',
    shortLabel: 'Sienes y rostro',
    tag: 'Origen Muscular y Cefaleas',
    title: 'Tensión facial, sienes y sobrecarga muscular',
    specialist: 'Dr. Juan Cruz Mandiola · Especialista TTM y Dolor Orofacial',
    specialistHref: '/equipo/dr-juan-cruz-mandiola',
    areaHref: '/dolor-orofacial',
    areaLabel: 'Explorar Dolor Orofacial',
    summary:
      'Muchas molestias confundidas con jaquecas o dolor de oído nacen en los músculos de la masticación. Un diagnóstico diferencial preciso evita soluciones temporales.',
    signals: [
      'Dolor de cabeza tensional al despertar o al final del día',
      'Sensación de rostro cansado o rigidez en cuello y mejillas',
      'Dolor facial atípico sin causa aparente en radiografías comunes',
    ],
    cx: 184,
    cy: 130,
    labelX: 300,
    labelY: 112,
  },
  {
    id: 'atm',
    shortLabel: 'Articulación ATM',
    tag: 'Mandíbula y Bruxismo',
    title: 'Chasquidos articulares, traba mandibular y bruxismo',
    specialist: 'Dr. Juan Cruz Mandiola · Especialista Registro SIS',
    specialistHref: '/equipo/dr-juan-cruz-mandiola',
    areaHref: '/trastornos-ttm-bruxismo',
    areaLabel: 'Ver TTM y Bruxismo',
    summary:
      'Evaluamos la dinámica completa de tu articulación temporomandibular para diseñar terapias conservadoras y planos oclusales de ajuste milimétrico.',
    signals: [
      'Chasquidos, crujidos o desvíos al abrir y cerrar la boca',
      'Apriete nocturno o diurno asociado a estrés y turnos',
      'Desgaste dentario o dolor delante del oído al masticar',
    ],
    cx: 156,
    cy: 174,
    labelX: 300,
    labelY: 174,
  },
  {
    id: 'dental',
    shortLabel: 'Diente y nervio',
    tag: 'Endodoncia y Preservación',
    title: 'Dolor dental punzante, sensibilidad profunda o infección',
    specialist: 'Dr. Óscar Albanés Hidalgo · Especialista en Endodoncia',
    specialistHref: '/equipo/dr-oscar-albanes-hidalgo',
    areaHref: '/endodoncia-calama',
    areaLabel: 'Conocer Endodoncia',
    summary:
      'Cuando el tejido pulpar interno se inflama, actuamos con instrumentación rotatoria moderna y localizadores digitales para cortar el dolor y salvar tu diente natural.',
    signals: [
      'Dolor intenso o prolongado frente al frío, calor o al morder',
      'Molestia pulsátil que empeora al acostarse por la noche',
      'Caries profundas, fracturas o necesidad de tratamiento de conducto',
    ],
    cx: 212,
    cy: 206,
    labelX: 300,
    labelY: 222,
  },
  {
    id: 'confort',
    shortLabel: 'Urgencia o temor',
    tag: 'Urgencias y Espacio Seguro',
    title: 'Dolor agudo hoy o ansiedad al visitar al dentista',
    specialist: 'Dr. Javier Beiza Ayala · Cirujano Dentista',
    specialistHref: JAVIER_PROFILE,
    areaHref: '/urgencias',
    areaLabel: 'Ir a Urgencias o TES',
    offersTes: true,
    summary:
      'Ya sea que necesites alivio inmediato por una urgencia o un acercamiento gradual sin juicios mediante Encuesta TES y videollamada SAV, caminamos a tu ritmo.',
    signals: [
      'Dolor dental agudo, inflamación o traumatismo reciente',
      'Años postergando el dentista por miedo o malas experiencias',
      'Necesidad de citas extendidas y Pacto de la Mano Levantada',
    ],
    cx: 194,
    cy: 236,
    labelX: 300,
    labelY: 274,
  },
] as const;

export function OrofacialPainMap() {
  const [activeId, setActiveId] = useState<ZoneId>('atm');
  const [hoveredId, setHoveredId] = useState<ZoneId | null>(null);
  const active = painZones.find((zone) => zone.id === activeId) ?? painZones[0];

  return (
    <section
      aria-labelledby="pain-map-heading"
      className="cado-dental-canvas relative overflow-hidden border-b border-[#E2E7E7] py-20 sm:py-24"
    >
      <div
        className="cado-aura pointer-events-none absolute -left-24 top-1/3 h-80 w-80 rounded-full bg-[#A14B92]/8 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-6 sm:px-8">
        <div className="mb-12 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div data-reveal className="space-y-4">
            <p className="section-eyebrow">Mapa interactivo de dolor orofacial</p>
            <h2
              id="pain-map-heading"
              className="font-title text-4xl font-semibold leading-[1.08] tracking-[-0.015em] text-[#513D49] text-balance sm:text-5xl"
            >
              Cada zona habla de un{' '}
              <em className="font-[family-name:var(--font-cormorant)] italic font-semibold text-[#A14B92]">
                origen distinto
              </em>
            </h2>
          </div>
          <p data-reveal className="text-sm leading-8 text-[#5C4E57] sm:text-base">
            Toca un punto del mapa anatómico para descubrir cómo nuestro equipo multidisciplinario diferencia el dolor dental, articular, muscular o agudo en Calama.
          </p>
        </div>

        <div className="grid items-stretch gap-8 lg:grid-cols-[0.95fr_1.05fr]">
          {/* Ilustración Anatómica Editorial Interactiva */}
          <div
            data-reveal="scale"
            className="cado-dental-pattern relative flex flex-col justify-between overflow-hidden rounded-[2.4rem] border border-[#E2E7E7] bg-[#F6F8F8] p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E7E7] bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#8A3D7D]">
                <DentalToothMark className="h-3.5 w-3.5 text-[#A14B92]" />
                <span>Guía anatómica CADO</span>
              </span>
              <span className="text-xs font-medium text-[#5C4E57]">Toca un punto morado</span>
            </div>

            <div className="relative mx-auto my-4 w-full max-w-[460px]">
              <Image
                src="/brand/mapa-orofacial-cado.webp"
                alt="Ilustración editorial de perfil facial sereno para ubicar zonas de dolor orofacial en CADO"
                width={920}
                height={720}
                sizes="(max-width: 1024px) 100vw, 460px"
                className="block h-auto w-full select-none mix-blend-multiply"
              />
              <svg
                viewBox="0 0 460 360"
                className="absolute inset-0 h-full w-full select-none"
                role="img"
                aria-label="Puntos interactivos de zonas de dolor orofacial: sienes, articulación mandibular ATM, dientes y urgencias"
              >
                {/* Trazados Bezier animados y nodos interactivos calibrados */}
                {painZones.map((zone) => {
                  const isActive = zone.id === active.id;
                  const isHovered = zone.id === hoveredId;
                  const midX = Math.round((zone.cx + zone.labelX) / 2);
                  const pathD = `M ${zone.cx} ${zone.cy} Q ${midX} ${zone.cy} ${zone.labelX - 10} ${zone.labelY}`;
                  return (
                    <g
                      key={zone.id}
                      onMouseEnter={() => setHoveredId(zone.id)}
                      onMouseLeave={() => setHoveredId((prev) => (prev === zone.id ? null : prev))}
                    >
                      <path
                        key={isActive ? `${zone.id}-active` : `${zone.id}-idle`}
                        d={pathD}
                        fill="none"
                        stroke={isActive ? '#A14B92' : isHovered ? '#8A3D7D' : '#9B8F98'}
                        strokeWidth={isActive ? '2.1' : isHovered ? '1.5' : '1.15'}
                        strokeDasharray={isActive ? undefined : '3 4'}
                        strokeLinecap="round"
                        className={isActive ? 'cado-draw-path' : 'transition-colors duration-200'}
                      />
                      {isActive && (
                        <>
                          <circle
                            cx={zone.cx}
                            cy={zone.cy}
                            r="11"
                            fill="none"
                            stroke="#A14B92"
                            strokeWidth="1.5"
                            className="cado-sonar-ring pointer-events-none"
                          />
                          <circle
                            cx={zone.cx}
                            cy={zone.cy}
                            r="11"
                            fill="none"
                            stroke="#A14B92"
                            strokeWidth="1.2"
                            style={{ animationDelay: '1.1s' }}
                            className="cado-sonar-ring pointer-events-none"
                          />
                          <circle
                            cx={zone.cx}
                            cy={zone.cy}
                            r="16"
                            fill="#A14B92"
                            fillOpacity="0.14"
                            className="pointer-events-none"
                          />
                        </>
                      )}
                      <circle
                        cx={zone.cx}
                        cy={zone.cy}
                        r={isActive ? '8.5' : isHovered ? '7.5' : '6.5'}
                        fill={isActive ? '#A14B92' : '#FFFFFF'}
                        stroke="#A14B92"
                        strokeWidth="2.4"
                        className="cursor-pointer transition-all duration-200"
                        onClick={() => setActiveId(zone.id)}
                      />
                      {isActive && (
                        <circle cx={zone.cx} cy={zone.cy} r="3" fill="#FFFFFF" className="pointer-events-none" />
                      )}
                      <text
                        x={zone.labelX}
                        y={zone.labelY + 4}
                        className="cursor-pointer text-[13px] font-bold transition-colors"
                        fill={isActive ? '#8A3D7D' : isHovered ? '#A14B92' : '#513D49'}
                        onClick={() => setActiveId(zone.id)}
                      >
                        {zone.shortLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Botones accesibles por teclado para todas las zonas */}
            <div role="tablist" aria-label="Zonas del mapa de dolor orofacial" className="grid grid-cols-2 gap-2">
              {painZones.map((zone) => {
                const selected = zone.id === active.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`pain-zone-panel-${zone.id}`}
                    id={`pain-zone-tab-${zone.id}`}
                    onClick={() => setActiveId(zone.id)}
                    className={`rounded-2xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all ${
                      selected
                        ? 'border-[#A14B92] bg-[#A14B92] text-white shadow-sm'
                        : 'border-[#E2E7E7] bg-white text-[#513D49] hover:border-[#A14B92]/50 hover:bg-[#F8EFF6]'
                    }`}
                  >
                    {zone.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ficha Editorial de la Zona Seleccionada */}
          <div
            key={active.id}
            role="tabpanel"
            id={`pain-zone-panel-${active.id}`}
            aria-labelledby={`pain-zone-tab-${active.id}`}
            data-spotlight
            className="cado-flow-enter cado-spotlight-card cado-card-glass flex flex-col justify-between rounded-[2.4rem] p-7 sm:p-10"
          >
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full bg-[#F8EFF6] px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#8A3D7D]">
                  {active.tag}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C4E57]">
                  <MapPin className="h-3.5 w-3.5 text-[#A14B92]" aria-hidden="true" />
                  <span>CADO Calama</span>
                </span>
              </div>

              <div className="space-y-3">
                <h3 className="font-title text-3xl font-semibold leading-tight text-[#513D49] sm:text-4xl">
                  {active.title}
                </h3>
                <p className="text-sm leading-8 text-[#5C4E57] sm:text-base">{active.summary}</p>
              </div>

              <div className="rounded-3xl border border-[#E2E7E7] bg-[#F6F8F8] p-5 sm:p-6">
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#8A3D7D]">
                  Señales frecuentes que evaluamos
                </p>
                <ul className="mt-3.5 space-y-2.5 text-sm leading-6 text-[#513D49]">
                  {active.signals.map((signal) => (
                    <li key={signal} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
                      <span>{signal}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#A14B92]/20 bg-[#F8EFF6]/70 px-5 py-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8A3D7D]">
                    Especialista de referencia
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#513D49]">{active.specialist}</p>
                </div>
                <Link href={active.specialistHref} className="cado-link-sweep shrink-0 text-xs">
                  <span>Ver perfil</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="mt-8 space-y-4 border-t border-[#E2E7E7] pt-6">
              <div className="flex flex-wrap items-center gap-3">
                <Link href={active.areaHref} className="btn-cado-primary material-button text-sm font-semibold">
                  <span>{active.areaLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                {active.offersTes && (
                  <Link href={TES_URL} className="btn-cado-secondary material-button text-sm font-semibold">
                    <span>Comenzar con Encuesta TES</span>
                  </Link>
                )}
              </div>
              <p className="flex items-center gap-1.5 text-xs text-[#5C4E57]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
                <span>Orientación educativa. Todo diagnóstico y plan requiere evaluación clínica presencial.</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
