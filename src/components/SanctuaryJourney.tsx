'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, HeartHandshake, ShieldCheck, Video } from 'lucide-react';
import { SAV_URL, TES_URL } from '@/lib/clinic';

const steps = [
  {
    number: '01',
    short: 'Encuesta TES',
    eyebrow: 'Paso 1 · Antes de venir',
    title: 'Tu Espacio Seguro (TES)',
    description:
      'Nos cuentas si prefieres música suave o silencio total, cuánta explicación quieres antes de cada paso y cómo te sientes hoy. Leemos tus respuestas antes de conocerte.',
    highlights: ['Sin juicios por el tiempo sin consultar', 'Preferencias de ambiente y ritmo', 'Toma menos de 2 minutos'],
    previewChips: ['Música suave', 'Silencio total', 'Explicación paso a paso', 'Pausas acordadas'],
    ctaLabel: 'Completar Encuesta TES',
    ctaHref: TES_URL,
    icon: HeartHandshake,
  },
  {
    number: '02',
    short: 'SAV 15 min',
    eyebrow: 'Paso 2 · Desde tu hogar',
    title: 'Sesión de Acercamiento Virtual (SAV)',
    description:
      'Una videollamada tranquila de 15 minutos por Google Meet con el Dr. Javier Beiza, sin sillón dental ni presión, para escucharte y resolver todas tus dudas.',
    highlights: ['Conversación directa desde casa', 'Horarios vespertinos pensados en Calama', 'Plan claro antes de ir a la clínica'],
    previewChips: ['Google Meet 15 min', 'Sin sillón dental', 'Horario vespertino'],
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
    highlights: ['Citas extendidas sin apuros', 'Pausas activas acordadas contigo', 'Tecnología digital para mayor confort'],
    previewChips: ['Señal de pausa', 'Citas extendidas', 'Escáner 3D sin pastas'],
    ctaLabel: 'Conocer al Dr. Javier Beiza',
    ctaHref: '/equipo/dr-javier-beiza',
    icon: ShieldCheck,
  },
] as const;

export function SanctuaryJourney() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedPrefs, setSelectedPrefs] = useState<string[]>(['Música suave', 'Explicación paso a paso']);
  const current = steps[activeIndex];
  const Icon = current.icon;

  const togglePref = (chip: string) => {
    setSelectedPrefs((prev) =>
      prev.includes(chip) ? (prev.length > 1 ? prev.filter((item) => item !== chip) : prev) : [...prev, chip],
    );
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
            <p className="section-eyebrow-light">Tu camino sin ansiedad</p>
            <h2 id="sanctuary-heading" className="font-title text-4xl font-semibold leading-[1.08] text-white sm:text-5xl text-balance">
              Un refugio clínico pensado para avanzar{' '}
              <em className="font-[family-name:var(--font-cormorant)] italic font-semibold text-[#F8EFF6]">a tu propio ritmo</em>
            </h2>
          </div>
          <div data-reveal className="space-y-2 lg:text-right">
            <p className="font-script text-2xl text-[#F8EFF6] sm:text-3xl">Sin juicios, paso a paso</p>
            <p className="text-sm leading-7 text-white/90">
              Explora cómo acompañamos tanto a pacientes con dolor agudo como a quienes llevan años evitando el dentista.
            </p>
          </div>
        </div>

        {/* Selector interactivo de los 3 pasos (A + C) */}
        <div className="mt-10 grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-stretch">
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
                  onClick={() => setActiveIndex(index)}
                  className={`group flex w-full items-start gap-4 rounded-3xl border p-5 text-left transition-all duration-300 ${
                    selected
                      ? 'border-white bg-white text-[#513D49] shadow-[0_20px_45px_-20px_rgba(65,46,59,0.5)]'
                      : 'border-white/25 bg-white/10 text-white backdrop-blur-sm hover:border-white/50 hover:bg-white/15'
                  }`}
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-title text-xl font-bold transition-colors ${
                      selected
                        ? 'bg-[#F8EFF6] text-[#8A3D7D]'
                        : 'bg-white/15 text-white'
                    }`}
                  >
                    {step.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className={`block text-[11px] font-bold uppercase tracking-[0.16em] ${selected ? 'text-[#8A3D7D]' : 'text-white/80'}`}>
                      {step.eyebrow}
                    </span>
                    <span className="mt-0.5 block font-title text-2xl font-semibold leading-snug">
                      {step.title}
                    </span>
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

          <div
            key={current.number}
            role="tabpanel"
            id={`sanctuary-panel-${current.number}`}
            aria-labelledby={`sanctuary-tab-${current.number}`}
            className="cado-flow-enter flex flex-col justify-between rounded-[2rem] border border-white/20 bg-white p-7 text-[#513D49] shadow-[0_24px_60px_-24px_rgba(65,46,59,0.45)] sm:p-9"
          >
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8EFF6] text-[#A14B92]">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="rounded-full border border-[#E2E7E7] bg-[#F6F8F8] px-3.5 py-1 text-xs font-semibold text-[#8A3D7D]">
                  Etapa {current.number} de 03
                </span>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8A3D7D]">{current.eyebrow}</p>
                <h3 className="mt-2 font-title text-3xl font-semibold leading-tight text-[#513D49] sm:text-4xl">
                  {current.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-[#5C4E57] sm:text-base sm:leading-8">
                  {current.description}
                </p>
              </div>

              <div className="space-y-2.5">
                {activeIndex === 0 && (
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#5C4E57]">
                    Prueba armar tu ambiente ideal (toca para elegir):
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {current.previewChips.map((chip) => {
                    if (activeIndex === 0) {
                      const picked = selectedPrefs.includes(chip);
                      return (
                        <button
                          key={chip}
                          type="button"
                          aria-pressed={picked}
                          onClick={() => togglePref(chip)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                            picked
                              ? 'border-[#A14B92] bg-[#A14B92] text-white shadow-sm'
                              : 'border-[#A14B92]/25 bg-[#F8EFF6] text-[#8A3D7D] hover:border-[#A14B92]'
                          }`}
                        >
                          {picked && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                          <span>{chip}</span>
                        </button>
                      );
                    }
                    return (
                      <span
                        key={chip}
                        className="rounded-full border border-[#A14B92]/20 bg-[#F8EFF6] px-3 py-1 text-xs font-semibold text-[#8A3D7D]"
                      >
                        {chip}
                      </span>
                    );
                  })}
                </div>
                {activeIndex === 0 && (
                  <p className="text-xs text-[#5C4E57]">
                    Tu vista previa: <strong className="text-[#8A3D7D]">{selectedPrefs.join(' · ')}</strong>
                  </p>
                )}
              </div>

              <ul className="space-y-2.5 border-t border-[#E2E7E7] pt-5 text-sm text-[#513D49]">
                {current.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E7E7] pt-6">
              <Link
                href={current.ctaHref}
                className="btn-cado-primary material-button text-sm font-semibold"
              >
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
