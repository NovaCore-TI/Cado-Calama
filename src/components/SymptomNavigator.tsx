'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, HeartHandshake, ShieldCheck, Sparkles, Stethoscope, Zap } from 'lucide-react';
import { JAVIER_PROFILE, TES_URL } from '@/lib/clinic';

const symptoms = [
  {
    id: 'urgencia',
    label: 'Dolor agudo o golpe hoy',
    icon: Zap,
    area: 'Urgencias Dentales y Triage',
    specialist: 'Dr. Javier Beiza · Equipo CADO',
    headline: 'Atención prioritaria para cortar el dolor desde la raíz',
    summary:
      'Si tienes dolor punzante que no cede, inflamación o sufriste un traumatismo dental, lo más importante es coordinar una evaluación oportuna y seguir primeros auxilios seguros mientras nos contactas.',
    points: [
      'Guía inmediata de primeros auxilios según tu molestia',
      'Contacto directo por teléfono o WhatsApp prioritario',
      'Resolución clínica definitiva en Calama',
    ],
    primaryLabel: 'Ir al protocolo de urgencias',
    primaryHref: '/urgencias',
    secondaryLabel: 'Escribir por WhatsApp',
    secondaryHref: '/contacto',
  },
  {
    id: 'mandibula',
    label: 'Tensión mandibular o bruxismo',
    icon: Stethoscope,
    area: 'TTM y Dolor Orofacial',
    specialist: 'Dr. Juan Cruz Mandiola · Especialista SIS',
    headline: 'Alivio de articulación ATM, apretamiento y cefaleas tensionales',
    summary:
      'Despertar con la mandíbula cansada, sentir chasquidos al abrir la boca o arrastrar dolores faciales y de cuello tiene solución cuando se estudia su origen neuromuscular y articular.',
    points: [
      'Evaluación estandarizada de la articulación temporomandibular',
      'Planos de estabilización oclusal diseñados a medida',
      'Horarios pensados para los ritmos y turnos de Calama',
    ],
    primaryLabel: 'Explorar TTM y Bruxismo',
    primaryHref: '/trastornos-ttm-bruxismo',
    secondaryLabel: 'Perfil Dr. Juan Cruz',
    secondaryHref: '/equipo/dr-juan-cruz-mandiola',
  },
  {
    id: 'conducto',
    label: 'Sensibilidad profunda / conducto',
    icon: Sparkles,
    area: 'Endodoncia de Precisión',
    specialist: 'Dr. Óscar Albanés Hidalgo · Especialista SIS',
    headline: 'Preserva tu diente natural con endodoncia moderna sin apuros',
    summary:
      'Cuando el nervio del diente se inflama o infecta, la instrumentación rotatoria y medición electrónica permiten tratamientos más ágiles, predecibles y con máximo confort.',
    points: [
      'Localizadores apicales digitales de precisión milimétrica',
      'Enfoque conservador orientado a evitar extracciones',
      'Explicación clara y pausas acordadas en cada paso',
    ],
    primaryLabel: 'Conocer Endodoncia CADO',
    primaryHref: '/endodoncia-calama',
    secondaryLabel: 'Perfil Dr. Óscar Albanés',
    secondaryHref: '/equipo/dr-oscar-albanes-hidalgo',
  },
  {
    id: 'miedo',
    label: 'Miedo o ansiedad al dentista',
    icon: HeartHandshake,
    area: 'Tu Espacio Seguro (TES + SAV)',
    specialist: 'Dr. Javier Beiza Ayala · +13 años de experiencia',
    headline: 'Empieza desde tu casa, sin sillón dental y sin juicios',
    summary:
      'Si postergaste tu salud oral por malas experiencias o temor al dolor, puedes contarnos tus preferencias en la Encuesta TES y conversar primero en una videollamada de 15 minutos.',
    points: [
      'Cero reproches por el tiempo sin consultar',
      'Pacto de la Mano Levantada para pausar al instante',
      'Videollamada previa (SAV) para conocer al doctor antes',
    ],
    primaryLabel: 'Comenzar Encuesta TES',
    primaryHref: TES_URL,
    secondaryLabel: 'Conocer al Dr. Javier Beiza',
    secondaryHref: JAVIER_PROFILE,
  },
] as const;

export function SymptomNavigator() {
  const [selectedId, setSelectedId] = useState<(typeof symptoms)[number]['id']>('urgencia');
  const active = symptoms.find((item) => item.id === selectedId) ?? symptoms[0];
  const ActiveIcon = active.icon;

  return (
    <div
      data-reveal
      className="material-card overflow-hidden rounded-[2.2rem] bg-white p-5 sm:p-8"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-[#E2E7E7] pb-6 lg:flex-row lg:items-end">
        <div className="space-y-2">
          <p className="section-eyebrow">Orientador rápido</p>
          <h3 className="font-title text-3xl font-semibold leading-tight text-[#513D49] sm:text-4xl">
            ¿Qué sientes hoy? Te guiamos al área indicada
          </h3>
        </div>
        <p className="max-w-sm text-xs leading-6 text-[#5C4E57]">
          Selecciona la situación que más se parece a tu molestia para ver el camino recomendado en CADO.
        </p>
      </div>

      {/* Selector de síntomas */}
      <div
        role="tablist"
        aria-label="Seleccionar tipo de molestia"
        className="mt-6 flex flex-wrap gap-2.5"
      >
        {symptoms.map((item) => {
          const isSelected = item.id === active.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`symptom-panel-${item.id}`}
              id={`symptom-tab-${item.id}`}
              onClick={() => setSelectedId(item.id)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold transition-all sm:px-5 sm:text-sm ${
                isSelected
                  ? 'border-[#A14B92] bg-[#A14B92] text-white shadow-[0_8px_20px_-10px_rgba(161,75,146,0.75)]'
                  : 'border-[#E2E7E7] bg-[#F6F8F8] text-[#513D49] hover:border-[#A14B92]/50 hover:bg-[#F8EFF6]'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isSelected ? 'text-white' : 'text-[#A14B92]'}`} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Panel de respuesta dinámica */}
      <div
        key={active.id}
        role="tabpanel"
        id={`symptom-panel-${active.id}`}
        aria-labelledby={`symptom-tab-${active.id}`}
        className="cado-flow-enter mt-6 grid gap-6 rounded-[1.8rem] border border-[#E2E7E7] bg-[#F6F8F8] p-6 sm:p-7 lg:grid-cols-[1.2fr_0.8fr] lg:items-center"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F8EFF6] text-[#A14B92]">
              <ActiveIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8A3D7D]">{active.area}</p>
              <p className="text-xs font-semibold text-[#5C4E57]">{active.specialist}</p>
            </div>
          </div>

          <h4 className="font-title text-2xl font-semibold leading-snug text-[#513D49] sm:text-3xl">
            {active.headline}
          </h4>
          <p className="text-sm leading-7 text-[#5C4E57]">{active.summary}</p>
        </div>

        <div className="space-y-5 rounded-3xl border border-[#E2E7E7] bg-white p-5 sm:p-6">
          <ul className="space-y-2.5 text-xs leading-6 text-[#513D49] sm:text-sm">
            {active.points.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
                <span>{point}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-3 border-t border-[#E2E7E7] pt-4">
            <Link href={active.primaryHref} className="btn-cado-primary material-button flex-1 text-xs font-semibold sm:text-sm">
              <span>{active.primaryLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href={active.secondaryHref} className="cado-link-sweep text-xs">
              <span>{active.secondaryLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-[#5C4E57]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#A14B92]" aria-hidden="true" />
            <span>Guía orientativa. Todo diagnóstico se confirma en evaluación presencial.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
