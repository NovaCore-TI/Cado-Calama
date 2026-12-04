'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Compass,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Lightbulb,
  MessageCircle,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type AdminTourSection =
  | 'resumen'
  | 'orientaciones'
  | 'disponibilidad'
  | 'derivaciones'
  | 'contenidos'
  | 'faq'
  | 'recursos'
  | 'testimonios'
  | 'integraciones';

interface TourStep {
  id: string;
  section: AdminTourSection;
  shortLabel: string;
  eyebrow: string;
  title: string;
  summary: string;
  highlights: string[];
  tip: string;
  icon: LucideIcon;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'bienvenida',
    section: 'resumen',
    shortLabel: 'Inicio',
    eyebrow: 'Recorrido interactivo · Intranet CADO',
    title: 'Bienvenido al Panel Clínico de CADO Odontología',
    summary:
      'Desde aquí gestionas tu agenda de Orientaciones Virtuales (SAV), el seguimiento a consulta presencial, tus artículos educativos, guías clínicas en PDF y la conexión con Google Calendar & Meet.',
    highlights: [
      'A medida que avances en este recorrido, el panel cambiará de módulo automáticamente para mostrarte cada sección.',
      'El indicador «En vivo» en la barra superior confirma que los cambios se sincronizan en tiempo real sin recargar la página.',
      'Tu sesión está aislada por profesional: solo ves tus citas, tus horarios y tu propia vinculación de Google.',
    ],
    tip: 'Puedes usar las flechas ← y → de tu teclado para recorrer los pasos o volver a abrir este tour cuando quieras desde «Tour guiado».',
    icon: Compass,
  },
  {
    id: 'resumen',
    section: 'resumen',
    shortLabel: 'Resumen',
    eyebrow: 'Módulo 1 · Vista General',
    title: 'Resumen y pulso diario de tu consulta',
    summary:
      'La vista general concentra tus métricas clave: citas telemáticas programadas, bloques disponibles para pacientes y accesos rápidos a las próximas atenciones.',
    highlights: [
      'Identifica de un vistazo cuántas orientaciones activas tienes pendientes y cuándo es la próxima.',
      'Revisa el estado de conexión con Supabase y sincronización con Google Calendar.',
      'Haz clic en «Actualizar vista» en cualquier momento si quieres forzar una lectura fresca.',
    ],
    tip: 'Si pierdes internet temporalmente, el panel mantiene tu sesión abierta y protege tus borradores locales hasta que vuelva la conexión.',
    icon: LayoutDashboard,
  },
  {
    id: 'orientaciones',
    section: 'orientaciones',
    shortLabel: 'Orientaciones',
    eyebrow: 'Módulo 2 · Atención Inicial (SAV)',
    title: 'Bandeja de Orientaciones y Test de Confort (TES)',
    summary:
      'Aquí llegan las videollamadas de 15 minutos agendadas por pacientes, junto con sus respuestas sensibles y acuerdos de confort para atenderlos sin ansiedad.',
    highlights: [
      'Abre la ficha completa de cada paciente para revisar su nivel de temor, pausas mandibulares, señal de parada y acompañante.',
      'Ingresa directo a la sala de Google Meet o reprograma/cierra la cita («Realizada», «No asistió» o «Cancelada»).',
      'Usa las vistas «Activas» e «Historial» y el buscador para encontrar rápidamente cualquier paciente o código de reserva.',
    ],
    tip: 'Al cerrar una orientación programada, el panel te pedirá confirmación y la moverá ordenadamente al Historial para mantener limpia tu bandeja.',
    icon: Users,
  },
  {
    id: 'disponibilidad',
    section: 'disponibilidad',
    shortLabel: 'Disponibilidad',
    eyebrow: 'Módulo 3 · Agenda Virtual',
    title: 'Horarios vespertinos, bloques manuales y bloqueos',
    summary:
      'Controla exactamente qué días y horas pueden reservar los pacientes en www.cadocalama.cl/agendar.',
    highlights: [
      'Usa «Generar semana estándar (L–S 19:00–19:45)» para habilitar en un clic todos los bloques vespertinos disponibles.',
      'Crea bloques específicos en cualquier hora (en intervalos de 5 minutos) dentro de los próximos 30 días sin solapar citas.',
      'Bloquea fechas completas (feriados, congresos o vacaciones) para impedir nuevas reservas en esos días.',
    ],
    tip: 'Si quitas un bloque donde ya existe una reserva activa, las citas confirmadas de tus pacientes permanecen siempre protegidas.',
    icon: CalendarDays,
  },
  {
    id: 'derivaciones',
    section: 'derivaciones',
    shortLabel: 'Derivaciones',
    eyebrow: 'Módulo 4 · Seguimiento Presencial',
    title: 'Derivaciones hacia atención presencial en Dentalink',
    summary:
      'Haz seguimiento a los pacientes que realizaron su orientación virtual y requieren continuar en consulta presencial en Edificio Espacio Parque.',
    highlights: [
      'Cambia el estado entre «Sin derivación», «Pendiente presencial» y «Derivada a Dentalink» en un clic.',
      'Las derivaciones se ordenan de la más reciente a la más antigua con buscador y paginación.',
      'Incluso sin conexión a internet puedes marcar una derivación y el panel la sincronizará automáticamente al reconectar.',
    ],
    tip: 'Mantener al día este tablero te permite detectar rápidamente pacientes con temor que necesitan seguimiento cercano antes de su primera visita física.',
    icon: ArrowRight,
  },
  {
    id: 'contenidos',
    section: 'contenidos',
    shortLabel: 'Blog',
    eyebrow: 'Módulo 5 · Educación sin Miedo',
    title: 'Gestor de Artículos del Blog con imágenes WebP',
    summary:
      'Redacta y publica contenido educativo sobre dolor orofacial, bruxismo, miedo dental y urgencias para posicionamiento en Google y apoyo a pacientes.',
    highlights: [
      'Usa el editor enriquecido para subtítulos, negritas, listas e imágenes internas optimizadas automáticamente a WebP.',
      'Sube una imagen de portada (con texto alternativo SEO) y revisa el resultado con «Previsualizar cambios» antes de publicar.',
      'Todo artículo nuevo se guarda primero como borrador; puedes editarlo, guardarlo localmente en tu dispositivo o retirarlo cuando quieras.',
    ],
    tip: 'Si dejas el campo «slug» vacío, el sistema genera automáticamente una URL limpia y amigable para Google a partir del título.',
    icon: FileText,
  },
  {
    id: 'faq',
    section: 'faq',
    shortLabel: 'FAQ',
    eyebrow: 'Módulo 6 · Dudas Frecuentes',
    title: 'Preguntas Frecuentes públicas',
    summary:
      'Administra las respuestas oficiales que aparecen en la página de Preguntas Frecuentes del sitio público.',
    highlights: [
      'Organiza las preguntas por categoría (Miedo dental, Horario vespertino, Dentalink y Procedimientos).',
      'Define el orden de aparición y oculta o reactiva cualquier pregunta sin tener que borrarla.',
      'El buscador público encuentra coincidencias aunque el paciente escriba sin tildes o con palabras en distinto orden.',
    ],
    tip: 'Cada vez que recibas una duda repetida por WhatsApp o SAV, agrégala aquí para ahorrar tiempo en futuras consultas.',
    icon: HelpCircle,
  },
  {
    id: 'recursos',
    section: 'recursos',
    shortLabel: 'Guías PDF',
    eyebrow: 'Módulo 7 · Guías para Pacientes',
    title: 'Generador de Guías Clínicas en PDF con marca CADO',
    summary:
      'Redacta indicaciones postoperatorias o preventivas en texto simple y el sistema genera automáticamente un PDF oficial con el diseño, logo y contacto de CADO.',
    highlights: [
      'Crea guías nuevas o edita las existentes separando las indicaciones por secciones y líneas.',
      'Toda guía nueva o editada queda como borrador privado hasta que la previsualices y confirmes «Revisar y publicar».',
      'Puedes retirar una guía de la biblioteca pública en cualquier momento con efecto inmediato.',
    ],
    tip: 'Las guías publicadas aparecen al instante en la sección «Guía para pacientes» del sitio web para lectura online o descarga.',
    icon: BookOpen,
  },
  {
    id: 'testimonios',
    section: 'testimonios',
    shortLabel: 'Testimonios',
    eyebrow: 'Módulo 8 · Confianza Real',
    title: 'Reseñas y testimonios de pacientes',
    summary:
      'Gestiona capturas de reseñas verificadas de Google para mostrarlas en la portada de www.cadocalama.cl.',
    highlights: [
      'Al subir una captura, el servidor elimina metadatos EXIF y genera variantes ligeras en WebP de forma segura.',
      'Las capturas permanecen privadas hasta que tú decidas publicarlas; si las retiras, dejan de servirse públicamente de inmediato.',
      'Cada profesional administra sus propias reseñas con total aislamiento.',
    ],
    tip: 'Recorta la captura priorizando el texto legible de la reseña para que se vea nítida tanto en computador como en teléfono.',
    icon: MessageCircle,
  },
  {
    id: 'integraciones',
    section: 'integraciones',
    shortLabel: 'Integraciones',
    eyebrow: 'Módulo 9 · Google Calendar & Meet',
    title: 'Vinculación con tu Google Calendar y Google Meet',
    summary:
      'Conecta tu cuenta de Google para que cada nueva reserva SAV cree automáticamente el evento en tu calendario y envíe el enlace de Google Meet al paciente.',
    highlights: [
      'Haz clic en «Vincular cuenta de Google Calendar» para autorizar tu calendario principal en segundos.',
      'Si una cita quedó pendiente por un corte de red, usa «Reintentar sincronización pendiente» para completarla.',
      'Puedes re-conectar o desvincular tu cuenta en cualquier momento: las credenciales guardadas se eliminan de inmediato.',
    ],
    tip: '¡Listo! Ya conoces toda la Intranet Clínica de CADO. Si necesitas repasar algún módulo más adelante, haz clic en «Tour guiado» arriba.',
    icon: Video,
  },
];

export function AdminTour({
  open,
  onClose,
  onNavigateSection,
  doctorName,
}: {
  open: boolean;
  onClose: (completed: boolean) => void;
  onNavigateSection: (section: AdminTourSection) => void;
  doctorName?: string;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const Icon = step.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const progress = Math.round(((stepIndex + 1) / TOUR_STEPS.length) * 100);

  useEffect(() => {
    if (!open) return;
    setStepIndex(0);
    onNavigateSection(TOUR_STEPS[0].section);
  }, [open, onNavigateSection]);

  useEffect(() => {
    if (!open) return;
    onNavigateSection(step.section);
  }, [open, step.section, onNavigateSection]);

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose(false);
      } else if (event.key === 'ArrowRight' && stepIndex < TOUR_STEPS.length - 1) {
        event.preventDefault();
        setStepIndex((prev) => Math.min(TOUR_STEPS.length - 1, prev + 1));
      } else if (event.key === 'ArrowLeft' && stepIndex > 0) {
        event.preventDefault();
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, stepIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#513D49]/55 p-4 backdrop-blur-sm sm:p-6"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(false);
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cado-admin-tour-title"
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] border border-[#E5D3E2] bg-white shadow-[0_28px_90px_rgba(81,61,73,0.32)] outline-none"
      >
        {/* Franja superior bicolor CADO */}
        <div className="flex h-1.5 w-full shrink-0">
          <div className="w-[65%] bg-[#513D49]" />
          <div className="w-[35%] bg-[#A14B92]" />
        </div>

        {/* Encabezado */}
        <div className="relative overflow-hidden border-b border-[#E2E7E7] bg-gradient-to-br from-[#F8EFF6] via-white to-[#F6F8F8] px-6 py-5 sm:px-8 sm:py-6">
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-[#A14B92]/10 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#A14B92] text-white shadow-sm">
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#8A3D7D] shadow-xs ring-1 ring-[#E5D3E2]">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {step.eyebrow}
                  </span>
                  <span className="text-[11px] font-semibold text-[#665D66]">
                    Paso {stepIndex + 1} de {TOUR_STEPS.length}
                  </span>
                </div>
                <h2
                  id="cado-admin-tour-title"
                  className="mt-1.5 font-title text-2xl font-semibold leading-tight text-[#513D49] sm:text-3xl"
                >
                  {isFirst && doctorName ? `Hola, ${doctorName}` : step.title}
                </h2>
                {isFirst && doctorName && (
                  <p className="mt-0.5 text-xs font-semibold text-[#8A3D7D]">{step.title}</p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onClose(false)}
              aria-label="Cerrar tour guiado"
              className="rounded-xl border border-[#E2E7E7] bg-white p-2 text-[#665D66] transition hover:border-[#A14B92]/40 hover:bg-[#F8EFF6] hover:text-[#513D49]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Barra de progreso */}
          <div className="relative mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#E5D3E2]/70">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#513D49] to-[#A14B92] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Contenido desplazable */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 sm:px-8 sm:py-6">
          <p className="text-sm leading-7 text-[#3B3138]">{step.summary}</p>

          <div className="rounded-2xl border border-[#E2E7E7] bg-[#F6F8F8] p-4 sm:p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A3D7D]">
              Qué puedes hacer en esta sección
            </p>
            <ul className="mt-3 space-y-2.5">
              {step.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-xs leading-6 text-[#513D49] sm:text-sm">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-[#E5D3E2] bg-[#F8EFF6] p-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#A14B92] shadow-xs">
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="text-xs leading-6 text-[#513D49]">
              <p className="font-bold text-[#8A3D7D]">Consejo práctico</p>
              <p className="mt-0.5">{step.tip}</p>
            </div>
          </div>

          {/* Saltos directos por módulo */}
          <div>
            <p className="mb-2 text-[11px] font-semibold text-[#766C75]">
              Ir directo a un módulo:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {TOUR_STEPS.map((item, idx) => {
                const active = idx === stepIndex;
                const done = idx < stepIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStepIndex(idx)}
                    aria-current={active ? 'step' : undefined}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                      active
                        ? 'bg-[#A14B92] text-white shadow-xs'
                        : done
                          ? 'bg-[#F8EFF6] text-[#8A3D7D] hover:bg-[#E5D3E2]/70'
                          : 'bg-[#F6F8F8] text-[#665D66] hover:bg-[#E2E7E7]/80'
                    }`}
                  >
                    {idx + 1}. {item.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Pie de acciones */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E7E7] bg-[#F6F8F8]/80 px-6 py-4 sm:px-8">
          <button
            type="button"
            onClick={() => onClose(false)}
            className="text-xs font-semibold text-[#665D66] underline-offset-4 hover:text-[#513D49] hover:underline"
          >
            Omitir recorrido
          </button>

          <div className="flex items-center gap-2.5">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                className="btn-cado-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Anterior</span>
              </button>
            )}

            {isLast ? (
              <button
                type="button"
                onClick={() => onClose(true)}
                className="btn-cado-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold shadow-sm"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Finalizar tour</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIndex((prev) => Math.min(TOUR_STEPS.length - 1, prev + 1))}
                className="btn-cado-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold shadow-sm"
              >
                <span>Siguiente</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminTour;
