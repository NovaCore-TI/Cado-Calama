'use client';

import { type CSSProperties, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Hand,
  HeartHandshake,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  ShieldCheck,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { JAVIER_PROFILE, SAV_URL, TES_URL } from '@/lib/clinic';
import { DentalToothMark } from '@/components/BrandPills';

const steps = [
  {
    number: '01',
    short: 'Encuesta TES',
    eyebrow: 'Paso 1 · Antes de venir',
    title: 'Tu Espacio Seguro (TES)',
    description:
      'Configura cómo quieres que te recibamos antes de pisar la clínica. El Dr. Javier Beiza lee personalmente tus preferencias para adaptar el ambiente y el ritmo desde el primer minuto.',
    ctaLabel: 'Guardar mis preferencias en la Encuesta TES',
    ctaHref: TES_URL,
    icon: HeartHandshake,
  },
  {
    number: '02',
    short: 'SAV 15 min',
    eyebrow: 'Paso 2 · Desde tu hogar',
    title: 'Sesión de Acercamiento Virtual (SAV)',
    description:
      'Una videollamada tranquila de 15 minutos por Google Meet con el Dr. Javier Beiza, sin sillón dental ni presión, para escucharte, conocernos y resolver todas tus dudas.',
    ctaLabel: 'Reservar mi SAV de 15 min',
    ctaHref: SAV_URL,
    icon: Video,
  },
  {
    number: '03',
    short: 'Pacto en Box',
    eyebrow: 'Paso 3 · En la clínica',
    title: 'El Pacto de la Mano Levantada',
    description:
      'En tu atención presencial tú mantienes el control absoluto. Si necesitas descansar la mandíbula, respirar o preguntar algo, levantas la mano y nos detenemos al instante.',
    ctaLabel: 'Conocer al Dr. Javier Beiza',
    ctaHref: JAVIER_PROFILE,
    icon: ShieldCheck,
  },
] as const;

type SoundChoice = 'musica' | 'silencio';
type PaceChoice = 'paso_a_paso' | 'esencial';
type BreakChoice = 'programadas' | 'demanda';

const breathPhases = [
  { label: 'Inhala despacio…', ms: 3000 },
  { label: 'Sostén suave…', ms: 1500 },
  { label: 'Exhala tranquilo…', ms: 3000 },
] as const;

const calmLevels = [
  { level: 1, label: 'Tranquilo', note: 'Podemos ir directo a tu evaluación o dejar tus preferencias listas en TES.' },
  { level: 2, label: 'Algo tenso', note: 'Te ayuda saber cada paso con claridad y acordar pausas breves.' },
  { level: 3, label: 'Nervioso', note: 'Recomendamos completar la Encuesta TES antes de acudir a la consulta.' },
  { level: 4, label: 'Con temor', note: 'Ideal comenzar con Encuesta TES + videollamada SAV de 15 min desde tu casa.' },
  { level: 5, label: 'Mucho miedo', note: 'Partimos 100 % desde casa sin sillón: TES + SAV con el Dr. Javier Beiza y Pacto de la Mano Levantada.' },
] as const;

export function SanctuaryJourney() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [sound, setSound] = useState<SoundChoice>('musica');
  const [pace, setPace] = useState<PaceChoice>('paso_a_paso');
  const [breaks, setBreaks] = useState<BreakChoice>('programadas');
  const [calmLevel, setCalmLevel] = useState<number>(3);
  const [handRaised, setHandRaised] = useState(false);
  const [breathStep, setBreathStep] = useState(0);
  const activeCalm = calmLevels[calmLevel - 1] ?? calmLevels[2];

  useEffect(() => {
    if (!handRaised) {
      setBreathStep(0);
      return;
    }
    const timer = window.setTimeout(() => {
      setBreathStep((prev) => (prev + 1) % breathPhases.length);
    }, breathPhases[breathStep].ms);
    return () => window.clearTimeout(timer);
  }, [handRaised, breathStep]);

  const current = steps[activeIndex];
  const Icon = current.icon;

  const selectStep = (index: number) => {
    setActiveIndex(index);
    if (index !== 2) setHandRaised(false);
  };

  return (
    <section
      aria-labelledby="sanctuary-heading"
      className="cado-purple-micro relative overflow-hidden py-20 text-white sm:py-24"
    >
      <div
        className="cado-aura pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="cado-aura pointer-events-none absolute -bottom-28 right-0 h-96 w-96 rounded-full bg-[#513D49]/35 blur-3xl"
        style={{ animationDelay: '-3.5s' }}
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-6 sm:px-8">
        <div className="grid items-end gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div data-reveal className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="section-eyebrow-light">Experiencia interactiva · Tu camino sin ansiedad</p>
              <span className="cado-liquid-glass-dark rounded-full px-3.5 py-1 text-[11px] font-semibold text-[#F8EFF6]">
                Exclusivo Dr. Javier Beiza · TES + SAV 15 min
              </span>
            </div>
            <h2
              id="sanctuary-heading"
              className="font-title text-4xl font-semibold leading-[1.08] text-white text-balance sm:text-5xl"
            >
              Un refugio clínico pensado para avanzar{' '}
              <em className="font-[family-name:var(--font-cormorant)] italic font-semibold text-[#F8EFF6]">
                a tu propio ritmo
              </em>
            </h2>
          </div>
          <div data-reveal className="space-y-2 lg:text-right">
            <p className="font-script text-2xl text-[#F8EFF6] sm:text-3xl">Pruébalo aquí mismo</p>
            <p className="text-sm leading-7 text-white/90">
              Explora las 3 etapas del método CADO y siente cómo funciona nuestro acompañamiento antes de agendar.
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[0.92fr_1.08fr] lg:items-stretch">
          {/* Selector de las 3 etapas */}
          <div role="tablist" aria-label="Pasos de acompañamiento CADO" className="flex flex-col gap-3">
            {steps.map((step, index) => {
              const selected = index === activeIndex;
              return (
                <button
                  key={step.number}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`sanctuary-panel-${step.number}`}
                  id={`sanctuary-tab-${step.number}`}
                  onClick={() => selectStep(index)}
                  className={`cado-liquid-btn group flex w-full items-start gap-4 rounded-3xl p-5 text-left transition-all duration-300 ${
                    selected
                      ? 'border border-white bg-white/95 text-[#513D49] shadow-[0_22px_50px_-20px_rgba(65,46,59,0.55)] backdrop-blur-xl'
                      : 'cado-liquid-glass-dark text-white hover:border-white/55'
                  }`}
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-title text-xl font-bold transition-colors ${
                      selected ? 'bg-[#F8EFF6] text-[#8A3D7D]' : 'bg-white/15 text-white'
                    }`}
                  >
                    {step.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span
                      className={`block text-[11px] font-bold uppercase tracking-[0.16em] ${
                        selected ? 'text-[#8A3D7D]' : 'text-white/80'
                      }`}
                    >
                      {step.eyebrow}
                    </span>
                    <span className="mt-0.5 block font-title text-2xl font-semibold leading-snug">
                      {step.title}
                    </span>
                    {index === 2 && !selected && (
                      <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#F8EFF6]">
                        <Hand className="h-3 w-3" aria-hidden="true" />
                        Demo interactiva de pausa
                      </span>
                    )}
                  </div>
                  <ArrowRight
                    className={`mt-2 h-4 w-4 shrink-0 transition-transform ${
                      selected ? 'translate-x-1 text-[#A14B92]' : 'text-white/75 group-hover:translate-x-1'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          {/* Escenario interactivo por etapa */}
          <div
            key={current.number}
            role="tabpanel"
            id={`sanctuary-panel-${current.number}`}
            aria-labelledby={`sanctuary-tab-${current.number}`}
            className={`cado-flow-enter flex flex-col justify-between rounded-[2.2rem] border p-6 shadow-[0_28px_70px_-24px_rgba(65,46,59,0.5)] transition-colors duration-500 sm:p-9 ${
              activeIndex === 2 && handRaised
                ? 'border-emerald-300 bg-gradient-to-br from-emerald-50 via-white to-[#F8EFF6] text-[#513D49]'
                : 'border-white/20 bg-white text-[#513D49]'
            }`}
          >
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8EFF6] text-[#A14B92]">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E7E7] bg-[#F6F8F8] px-3.5 py-1 text-xs font-semibold text-[#8A3D7D]">
                  <DentalToothMark className="h-3.5 w-3.5 text-[#A14B92]" />
                  <span>Etapa {current.number} de 03</span>
                </span>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8A3D7D]">{current.eyebrow}</p>
                <h3 className="mt-1.5 font-title text-3xl font-semibold leading-tight text-[#513D49] sm:text-4xl">
                  {current.title}
                </h3>
                <p className="mt-2.5 text-sm leading-7 text-[#5C4E57]">{current.description}</p>
              </div>

              {/* ETAPA 1: Configurador en vivo del Box CADO */}
              {activeIndex === 0 && (
                <div className="space-y-4">
                  <div className="grid gap-3 xl:grid-cols-3 sm:grid-cols-2">
                    <div className="space-y-1.5 rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-3">
                      <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A3D7D]">
                        Ambiente sonoro
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          aria-pressed={sound === 'musica'}
                          onClick={() => setSound('musica')}
                          className={`cado-liquid-btn inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl px-1.5 py-2 text-[11px] font-semibold ${
                            sound === 'musica'
                              ? 'bg-[#A14B92] text-white'
                              : 'bg-white text-[#513D49] hover:bg-[#F8EFF6]'
                          }`}
                        >
                          <Volume2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Música</span>
                        </button>
                        <button
                          type="button"
                          aria-pressed={sound === 'silencio'}
                          onClick={() => setSound('silencio')}
                          className={`cado-liquid-btn inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl px-1.5 py-2 text-[11px] font-semibold ${
                            sound === 'silencio'
                              ? 'bg-[#A14B92] text-white'
                              : 'bg-white text-[#513D49] hover:bg-[#F8EFF6]'
                          }`}
                        >
                          <VolumeX className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Silencio</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-3">
                      <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A3D7D]">
                        Explicación
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          aria-pressed={pace === 'paso_a_paso'}
                          onClick={() => setPace('paso_a_paso')}
                          className={`cado-liquid-btn whitespace-nowrap rounded-xl px-1.5 py-2 text-[11px] font-semibold ${
                            pace === 'paso_a_paso'
                              ? 'bg-[#A14B92] text-white'
                              : 'bg-white text-[#513D49] hover:bg-[#F8EFF6]'
                          }`}
                        >
                          Paso a paso
                        </button>
                        <button
                          type="button"
                          aria-pressed={pace === 'esencial'}
                          onClick={() => setPace('esencial')}
                          className={`cado-liquid-btn whitespace-nowrap rounded-xl px-1.5 py-2 text-[11px] font-semibold ${
                            pace === 'esencial'
                              ? 'bg-[#A14B92] text-white'
                              : 'bg-white text-[#513D49] hover:bg-[#F8EFF6]'
                          }`}
                        >
                          Lo esencial
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-3 sm:col-span-2 xl:col-span-1">
                      <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A3D7D]">
                        Pausas
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          aria-pressed={breaks === 'programadas'}
                          onClick={() => setBreaks('programadas')}
                          className={`cado-liquid-btn whitespace-nowrap rounded-xl px-1.5 py-2 text-[11px] font-semibold ${
                            breaks === 'programadas'
                              ? 'bg-[#A14B92] text-white'
                              : 'bg-white text-[#513D49] hover:bg-[#F8EFF6]'
                          }`}
                        >
                          Cada 5 min
                        </button>
                        <button
                          type="button"
                          aria-pressed={breaks === 'demanda'}
                          onClick={() => setBreaks('demanda')}
                          className={`cado-liquid-btn whitespace-nowrap rounded-xl px-1.5 py-2 text-[11px] font-semibold ${
                            breaks === 'demanda'
                              ? 'bg-[#A14B92] text-white'
                              : 'bg-white text-[#513D49] hover:bg-[#F8EFF6]'
                          }`}
                        >
                          Al pedirlo
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Calibrador interactivo de nivel de temor */}
                  <div className="rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="sanctuary-calm-slider" className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8A3D7D]">
                        ¿Cómo te sientes hoy frente al dentista?
                      </label>
                      <span className="rounded-full bg-white px-3 py-0.5 text-xs font-bold text-[#513D49] shadow-2xs ring-1 ring-[#E2E7E7]">
                        {activeCalm.level}/5 · {activeCalm.label}
                      </span>
                    </div>
                    <input
                      id="sanctuary-calm-slider"
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={calmLevel}
                      onChange={(e) => setCalmLevel(Number(e.target.value))}
                      style={{ '--slider-pct': `${((calmLevel - 1) / 4) * 100}%` } as CSSProperties}
                      className="cado-liquid-slider mt-3.5 w-full cursor-pointer"
                    />
                    <div className="mt-1.5 flex justify-between text-[10px] font-medium text-[#5C4E57]" aria-hidden="true">
                      <span>Tranquilo</span>
                      <span>Nervioso</span>
                      <span>Mucho miedo</span>
                    </div>
                    <p className="mt-2.5 text-xs leading-6 text-[#513D49]">{activeCalm.note}</p>
                  </div>

                  {/* Tarjeta en vivo de resumen preparado para el doctor */}
                  <div className="rounded-2xl border border-[#A14B92]/25 bg-[#F8EFF6]/80 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#8A3D7D]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#A14B92]" aria-hidden="true" />
                        <span>Vista previa de tu ficha TES para el doctor</span>
                      </span>
                      <span className="text-[11px] font-medium text-[#5C4E57]">Box preparado antes de entrar</span>
                    </div>
                    <p className="mt-2 text-xs leading-6 text-[#513D49] sm:text-sm">
                      <strong>Ambiente:</strong>{' '}
                      {sound === 'musica' ? 'Música suave de fondo' : 'Silencio y calma total'} ·{' '}
                      <strong>Comunicación:</strong>{' '}
                      {pace === 'paso_a_paso' ? 'Anticipar cada paso en lenguaje claro' : 'Directo y sin tecnicismos'} ·{' '}
                      <strong>Pausas:</strong>{' '}
                      {breaks === 'programadas' ? 'Descansos mandibulares cada 5–7 min' : 'A tu señal cuando quieras'}.
                    </p>
                  </div>
                </div>
              )}

              {/* ETAPA 2: Vista previa de sala SAV 15 minutos */}
              {activeIndex === 1 && (
                <div className="rounded-3xl border border-[#E2E7E7] bg-[#F6F8F8] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-[#513D49] font-title text-lg font-semibold text-white">
                        JB
                        <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#513D49]">Dr. Javier Beiza · Sala Google Meet</p>
                        <p className="text-xs text-[#5C4E57]">15 minutos · Horarios vespertinos en Calama</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800 ring-1 ring-emerald-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                      Sin sillón dental
                    </span>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-2xl border border-[#E2E7E7] bg-white p-4 text-xs leading-6 text-[#513D49] sm:text-sm">
                    <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
                    <p>
                      «Primero te escucho desde la comodidad de tu casa, revisamos juntos tus dudas y recién cuando te sientas tranquilo coordinamos tu visita presencial.»
                    </p>
                  </div>

                  <ul className="grid gap-2 text-xs font-medium text-[#513D49] sm:grid-cols-3">
                    {['Enlace privado en tu correo', 'Compatible con turnos mineros', 'Sin diagnóstico apresurado'].map(
                      (item) => (
                        <li key={item} className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#A14B92]" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ),
                    )}
                  </ul>
                </div>
              )}

              {/* ETAPA 3: Demo interactiva del Pacto de la Mano Levantada */}
              {activeIndex === 2 && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`rounded-3xl border p-5 transition-all duration-500 sm:p-6 ${
                    handRaised
                      ? 'border-emerald-300 bg-white shadow-[0_14px_36px_-18px_rgba(16,185,129,0.35)]'
                      : 'border-[#E2E7E7] bg-[#F6F8F8]'
                  }`}
                >
                  <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4">
                      <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                        {handRaised && (
                          <>
                            <span
                              className="cado-calm-orb pointer-events-none absolute -inset-1 rounded-full bg-emerald-400/25"
                              aria-hidden="true"
                            />
                            <span
                              className="cado-breathe-ring pointer-events-none absolute inset-0 rounded-full border border-emerald-500/40"
                              aria-hidden="true"
                            />
                          </>
                        )}
                        <span
                          className={`relative flex h-12 w-12 items-center justify-center rounded-2xl transition-all duration-500 ${
                            handRaised
                              ? 'scale-105 bg-emerald-700 text-white shadow-md'
                              : 'bg-[#F8EFF6] text-[#A14B92]'
                          }`}
                        >
                          {handRaised ? (
                            <PauseCircle className="h-6 w-6" aria-hidden="true" />
                          ) : (
                            <Hand className="h-6 w-6" aria-hidden="true" />
                          )}
                        </span>
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p
                            className={`text-xs font-bold uppercase tracking-[0.14em] ${
                              handRaised ? 'text-emerald-800' : 'text-[#8A3D7D]'
                            }`}
                          >
                            {handRaised ? 'Pausa inmediata activada' : 'Simulación del Pacto en Box'}
                          </p>
                          {handRaised && (
                            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                              {breathPhases[breathStep].label}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[#513D49]">
                          {handRaised
                            ? 'Nos detuvimos al instante. Respira tranquilo, descansa tu mandíbula o pregúntanos lo que necesites.'
                            : 'Toca el botón para ver cómo respondemos cuando levantas tu mano durante una atención.'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setHandRaised((prev) => !prev)}
                      className={`cado-liquid-btn inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold ${
                        handRaised
                          ? 'border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                          : 'bg-[#A14B92] text-white hover:bg-[#8C3C7E]'
                      }`}
                    >
                      {handRaised ? (
                        <>
                          <PlayCircle className="h-4 w-4" aria-hidden="true" />
                          <span>Listo para continuar</span>
                        </>
                      ) : (
                        <>
                          <Hand className="h-4 w-4" aria-hidden="true" />
                          <span>Probar señal de pausa</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E7E7] pt-6">
              <Link href={current.ctaHref} className="btn-cado-primary material-button text-sm font-semibold">
                <span>{current.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {steps.map((s, i) => (
                  <span
                    key={s.number}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      i === activeIndex ? 'w-8 bg-[#A14B92]' : 'w-2 bg-[#E2E7E7]'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
