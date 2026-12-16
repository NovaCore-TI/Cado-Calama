'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Columns3, Minus, Route } from 'lucide-react';
import { TES_URL } from '@/lib/clinic';
import { DentalToothMark } from '@/components/BrandPills';

const contrasts = [
  {
    axis: 'Tiempo y escucha',
    traditional: 'Consultas breves y apuradas donde apenas alcanzas a explicar tu historia o tus dudas.',
    cado: 'Citas extendidas sin prisas. Escuchamos el origen de tu dolor y tus tiempos antes de revisar.',
  },
  {
    axis: 'Miedo y control en box',
    traditional: 'Sensación de perder el control en el sillón o temor a recibir reproches por años sin consultar.',
    cado: 'Entorno 100% libre de juicios con el Pacto de la Mano Levantada para pausar al instante.',
  },
  {
    axis: 'Diagnóstico del dolor',
    traditional: 'Soluciones temporales que no distinguen si la molestia es dental, articular, muscular o neural.',
    cado: 'Diagnóstico diferencial coordinado entre urgencias, endodoncia mecanizada y especialistas en TTM / Dolor Orofacial.',
  },
  {
    axis: 'Primer acercamiento',
    traditional: 'Llegar directo a una consulta sin conocer al doctor ni poder anticipar tus necesidades de confort.',
    cado: 'Con el Dr. Javier Beiza puedes iniciar con Encuesta TES + videollamada SAV de 15 min desde tu casa.',
  },
] as const;

const pathway = [
  {
    step: '01',
    title: 'Nos cuentas qué sientes',
    tag: 'Primer contacto claro',
    detail:
      'Eliges tu vía según lo que necesitas hoy: urgencia dental, dolor mandibular/TTM, endodoncia mecanizada o Encuesta TES + SAV (Dr. Javier Beiza).',
  },
  {
    step: '02',
    title: 'Derivación al especialista indicado',
    tag: 'Equipo Registro SIS',
    detail:
      'Coordinamos tu caso directamente con el profesional que corresponde a tu origen de dolor: urgencias y acompañamiento, TTM/bruxismo o endodoncia.',
  },
  {
    step: '03',
    title: 'Diagnóstico diferencial preciso',
    tag: 'Tecnología digital',
    detail:
      'Diferenciamos la causa exacta —dental, muscular, articular o neurálgica— con apoyo de equipamiento digital y explicaciones en lenguaje sencillo.',
  },
  {
    step: '04',
    title: 'Alivio definitivo y seguimiento',
    tag: 'A tu propio ritmo',
    detail:
      'Ejecutamos un plan conservador, claro y sin sorpresas, con citas compatibles con los horarios y turnos de Calama.',
  },
] as const;

export function CareComparison() {
  const [mode, setMode] = useState<'comparison' | 'journey'>('comparison');
  const [activeRow, setActiveRow] = useState<number>(0);
  const [activeMilestone, setActiveMilestone] = useState<number>(0);
  const tabListRef = useRef<HTMLDivElement>(null);
  const [tabLens, setTabLens] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const syncTabLens = useCallback(() => {
    const container = tabListRef.current;
    if (!container) return;
    const activeTab = container.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!activeTab) return;
    const cRect = container.getBoundingClientRect();
    const tRect = activeTab.getBoundingClientRect();
    if (tRect.width <= 0) return;
    setTabLens({ left: tRect.left - cRect.left, width: tRect.width, ready: true });
  }, []);

  useEffect(() => {
    syncTabLens();
    window.addEventListener('resize', syncTabLens, { passive: true });
    return () => window.removeEventListener('resize', syncTabLens);
  }, [mode, syncTabLens]);

  return (
    <section
      aria-labelledby="care-comparison-heading"
      className="relative border-y border-[#E2E7E7] bg-[#F6F8F8]/58 py-20 backdrop-blur-[1px] sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div data-reveal className="max-w-3xl space-y-4">
            <p className="section-eyebrow">Una forma distinta de cuidar</p>
            <h2
              id="care-comparison-heading"
              className="font-title text-4xl font-semibold leading-[1.08] tracking-[-0.015em] text-[#513D49] text-balance sm:text-5xl"
            >
              Lo que suele alejarte del dentista vs.{' '}
              <em className="font-[family-name:var(--font-cormorant)] italic font-semibold text-[#A14B92]">
                la experiencia CADO
              </em>
            </h2>
          </div>

          {/* Selector de vista interactivo con lente Liquid Glass deslizante */}
          <div
            ref={tabListRef}
            role="tablist"
            aria-label="Modo de visualización de experiencia CADO"
            className="cado-liquid-capsule relative inline-flex self-start rounded-full p-1.5 lg:self-end"
          >
            <span
              aria-hidden="true"
              className="cado-liquid-lens-purple inset-y-1.5 left-0 z-0"
              style={{
                transform: `translate3d(${tabLens.left}px, 0, 0)`,
                width: `${tabLens.width}px`,
                opacity: tabLens.ready ? 1 : 0,
              }}
            />
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'comparison'}
              onClick={() => setMode('comparison')}
              className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                mode === 'comparison'
                  ? `${tabLens.ready ? '' : 'bg-[#A14B92]'} text-white`
                  : 'text-[#513D49] hover:text-[#8A3D7D]'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Comparativa</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'journey'}
              onClick={() => setMode('journey')}
              className={`relative z-10 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                mode === 'journey'
                  ? `${tabLens.ready ? '' : 'bg-[#A14B92]'} text-white`
                  : 'text-[#513D49] hover:text-[#8A3D7D]'
              }`}
            >
              <Route className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tu recorrido en 4 pasos</span>
            </button>
          </div>
        </div>

        {mode === 'comparison' ? (
          /* Tabla editorial interactiva estilo Cartesian */
          <div
            key="comparison"
            data-reveal="scale"
            className="cado-flow-enter overflow-hidden rounded-[2.2rem] border border-[#E2E7E7] bg-white shadow-[0_24px_60px_-30px_rgba(81,61,73,0.16)]"
          >
            <div className="hidden grid-cols-[0.85fr_1fr_1.15fr] border-b border-[#E2E7E7] text-xs font-bold uppercase tracking-[0.16em] md:grid">
              <div className="px-7 py-4 text-[#5C4E57]">Dimensión</div>
              <div className="border-l border-[#E2E7E7] bg-[#F6F8F8] px-7 py-4 text-[#5C4E57]">
                Experiencia habitual
              </div>
              <div className="flex items-center gap-2 border-l border-[#A14B92]/25 bg-[#F8EFF6] px-7 py-4 text-[#8A3D7D]">
                <DentalToothMark className="h-4 w-4 text-[#A14B92]" />
                <span>En CADO Odontología</span>
              </div>
            </div>

            <div className="divide-y divide-[#E2E7E7]">
              {contrasts.map((row, idx) => {
                const focused = idx === activeRow;
                return (
                  <div
                    key={row.axis}
                    onMouseEnter={() => setActiveRow(idx)}
                    onClick={() => setActiveRow(idx)}
                    className={`grid cursor-pointer transition-colors duration-300 md:grid-cols-[0.85fr_1fr_1.15fr] ${
                      focused ? 'bg-[#F8EFF6]/25' : 'hover:bg-[#F6F8F8]/40'
                    }`}
                  >
                    <div
                      className={`flex items-center gap-3 border-l-4 px-6 py-5 transition-colors sm:px-7 ${
                        focused ? 'border-[#A14B92]' : 'border-transparent'
                      }`}
                    >
                      <span
                        className={`font-title text-2xl font-semibold transition-colors ${
                          focused ? 'text-[#A14B92]' : 'text-[#B3BFBF]'
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <h3 className="font-title text-2xl font-semibold leading-snug text-[#513D49]">
                        {row.axis}
                      </h3>
                    </div>

                    <div
                      className={`border-t border-[#E2E7E7] px-6 py-5 text-sm leading-7 transition-opacity md:border-l md:border-t-0 sm:px-7 ${
                        focused ? 'bg-[#F6F8F8]/90 text-[#5C4E57]/80' : 'bg-[#F6F8F8]/55 text-[#5C4E57]'
                      }`}
                    >
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#766C75] md:hidden">
                        Experiencia habitual
                      </p>
                      <div className="flex items-start gap-2.5">
                        <Minus className="mt-1.5 h-3.5 w-3.5 shrink-0 text-[#B3BFBF]" aria-hidden="true" />
                        <span>{row.traditional}</span>
                      </div>
                    </div>

                    <div
                      className={`border-t border-[#A14B92]/20 px-6 py-5 text-sm leading-7 text-[#513D49] transition-colors md:border-l md:border-t-0 sm:px-7 ${
                        focused ? 'bg-[#F8EFF6]/85' : 'bg-[#F8EFF6]/35'
                      }`}
                    >
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A3D7D] md:hidden">
                        En CADO Odontología
                      </p>
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2
                          className={`mt-1 h-4 w-4 shrink-0 transition-transform ${
                            focused ? 'scale-110 text-[#A14B92]' : 'text-[#A14B92]/75'
                          }`}
                          aria-hidden="true"
                        />
                        <span className={focused ? 'font-semibold text-[#513D49]' : 'font-medium'}>{row.cado}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col items-start justify-between gap-4 border-t border-[#E2E7E7] bg-white px-6 py-5 sm:flex-row sm:items-center sm:px-7">
              <p className="font-script text-xl text-[#A14B92] sm:text-2xl">
                Tu ritmo y tu tranquilidad siempre van primero.
              </p>
              <Link href={TES_URL} className="btn-cado-primary material-button shrink-0 text-xs font-semibold sm:text-sm">
                <span>Probar la Encuesta TES (Dr. Javier Beiza)</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          /* Recorrido clínico interactivo en 4 hitos con haz de progreso animado */
          <div
            key="journey"
            className="cado-flow-enter rounded-[2.2rem] border border-[#E2E7E7] bg-white p-6 shadow-[0_24px_60px_-30px_rgba(81,61,73,0.16)] sm:p-9"
          >
            {/* Haz horizontal cinético */}
            <div className="relative mb-8 hidden lg:block" aria-hidden="true">
              <div className="h-[2px] w-full rounded-full bg-[#E2E7E7]" />
              <div
                className="absolute left-0 top-0 h-[2px] rounded-full bg-gradient-to-r from-[#B3BFBF] via-[#A14B92] to-[#8C3C7E] transition-all duration-500 ease-out"
                style={{ width: `${((activeMilestone + 1) / pathway.length) * 100}%` }}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {pathway.map((item, idx) => {
                const reached = idx <= activeMilestone;
                const current = idx === activeMilestone;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveMilestone(idx)}
                    onMouseEnter={() => setActiveMilestone(idx)}
                    className={`group flex flex-col justify-between rounded-3xl border p-5 text-left transition-all duration-300 ${
                      current
                        ? 'border-[#A14B92] bg-[#F8EFF6]/70 shadow-[0_18px_40px_-24px_rgba(161,75,146,0.45)]'
                        : reached
                          ? 'border-[#A14B92]/30 bg-white'
                          : 'border-[#E2E7E7] bg-[#F6F8F8]/60 hover:border-[#A14B92]/40 hover:bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-2xl font-title text-xl font-bold transition-colors ${
                            current
                              ? 'bg-[#A14B92] text-white'
                              : reached
                                ? 'bg-[#F8EFF6] text-[#8A3D7D]'
                                : 'bg-white text-[#5C4E57]'
                          }`}
                        >
                          {item.step}
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8A3D7D] ring-1 ring-[#E2E7E7]">
                          {item.tag}
                        </span>
                      </div>
                      <h3 className="mt-4 font-title text-2xl font-semibold leading-snug text-[#513D49]">
                        {item.title}
                      </h3>
                      <p className="mt-2.5 text-xs leading-6 text-[#5C4E57] sm:text-sm">{item.detail}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
