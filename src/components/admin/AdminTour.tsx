'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Compass,
  Crosshair,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Lightbulb,
  MessageCircle,
  Radio,
  Sparkles,
  Users,
  Video,
  X,
  Zap,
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

type Placement = 'right' | 'bottom' | 'top' | 'left';

interface TourStep {
  id: string;
  section: AdminTourSection;
  target: string;
  targetLabel: string;
  shortLabel: string;
  eyebrow: string;
  title: string;
  summary: string;
  highlights: string[];
  tip: string;
  placement: Placement;
  icon: LucideIcon;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'navegacion',
    section: 'resumen',
    target: '[data-tour="sidebar-nav"]',
    targetLabel: 'Menú de módulos clínicos',
    shortLabel: 'Menú',
    eyebrow: 'Recorrido interactivo · Paso 1',
    title: 'Navega entre todos los módulos de tu Intranet',
    summary:
      'Desde esta barra lateral accedes en un clic a toda tu operación clínica: citas SAV, horarios, derivaciones, blog, preguntas frecuentes, guías PDF, testimonios y Google Calendar.',
    highlights: [
      'El número junto a «Orientaciones» indica cuántas citas programadas tienes activas.',
      'Tu sesión está aislada por profesional: solo ves tus propios horarios, citas y vinculación de Google.',
    ],
    tip: 'Mientras avanzas en este recorrido, el panel irá cambiando de sección y señalando cada herramienta real en pantalla.',
    placement: 'right',
    icon: Compass,
  },
  {
    id: 'realtime',
    section: 'resumen',
    target: '[data-tour="realtime-bar"]',
    targetLabel: 'Controles en vivo y actualización',
    shortLabel: 'En vivo',
    eyebrow: 'Sincronización · Paso 2',
    title: 'Estado en tiempo real sin recargar la página',
    summary:
      'El indicador «En vivo» confirma que nuevas reservas, cambios de agenda o publicaciones llegan automáticamente al panel.',
    highlights: [
      'Si quieres forzar una lectura inmediata, haz clic en «Actualizar vista».',
      'Desde aquí también puedes volver a abrir este «Tour guiado» cuando necesites repasar algún flujo.',
    ],
    tip: 'Si pierdes conexión momentáneamente, tu sesión NO se cierra y tus borradores quedan protegidos en este navegador.',
    placement: 'bottom',
    icon: Radio,
  },
  {
    id: 'resumen',
    section: 'resumen',
    target: '[data-tour="resumen-kpis"]',
    targetLabel: 'Indicadores del Panel Clínico',
    shortLabel: 'Resumen',
    eyebrow: 'Módulo 1 · Vista General',
    title: 'Pulso diario de tu agenda y derivaciones',
    summary:
      'Estas tarjetas resumen al instante tus orientaciones programadas, bloques disponibles para pacientes y seguimientos presenciales.',
    highlights: [
      'Detecta rápido si te quedan pocos horarios libres para la semana.',
      'Justo debajo verás tus próximas orientaciones con acceso directo a la ficha y sala de Meet.',
    ],
    tip: 'Ideal para revisar en 10 segundos antes de empezar tu jornada vespertina.',
    placement: 'bottom',
    icon: LayoutDashboard,
  },
  {
    id: 'orientaciones',
    section: 'orientaciones',
    target: '[data-tour="orientaciones-panel"]',
    targetLabel: 'Bandeja de Orientaciones (SAV)',
    shortLabel: 'Orientaciones',
    eyebrow: 'Módulo 2 · Atención Inicial',
    title: 'Revisa fichas, Test de Confort y cierra citas',
    summary:
      'Aquí aparecen las videollamadas de 15 minutos reservadas por tus pacientes, divididas entre «Activas» e «Historial».',
    highlights: [
      'Abre «Ver ficha completa» para revisar nivel de temor, pausas mandibulares, señal de parada y acompañante.',
      'Entra directo a Google Meet y, al terminar, cambia el estado a «Realizada», «No asistió» o «Cancelada».',
    ],
    tip: 'Al cerrar una cita programada el panel te pide confirmación y la ordena automáticamente en el Historial.',
    placement: 'top',
    icon: Users,
  },
  {
    id: 'disponibilidad-rapida',
    section: 'disponibilidad',
    target: '[data-tour="disponibilidad-actions"]',
    targetLabel: 'Generar semana estándar',
    shortLabel: 'Semana',
    eyebrow: 'Módulo 3 · Agenda Rápida',
    title: 'Habilita toda tu semana vespertina en un clic',
    summary:
      'Con este botón creas de una sola vez los bloques estándar de lunes a sábado (19:00, 19:15, 19:30 y 19:45) sin duplicar horas ni tocar citas existentes.',
    highlights: [
      'Respeta automáticamente feriados o días que hayas bloqueado y horarios que ya pasaron en hora de Chile.',
      'Los bloques habilitados aparecen al instante para los pacientes en /agendar.',
    ],
    tip: 'Cada domingo o lunes presiona este botón y deja tu semana lista en segundos.',
    placement: 'bottom',
    icon: Zap,
  },
  {
    id: 'disponibilidad-manual',
    section: 'disponibilidad',
    target: '[data-tour="disponibilidad-manual"]',
    targetLabel: 'Bloques manuales y bloqueo de días',
    shortLabel: 'Horarios',
    eyebrow: 'Módulo 3 · Control Fino',
    title: 'Agrega horas específicas o bloquea días completos',
    summary:
      '¿Necesitas abrir un horario fuera de las 19:00 o bloquear un feriado? Hazlo aquí con total precisión.',
    highlights: [
      'Añade bloques manuales a cualquier hora (en pasos de 5 minutos, hasta 23:45) dentro de los próximos 30 días.',
      'Bloquea una fecha completa para impedir nuevas reservas mientras proteges las citas ya confirmadas.',
    ],
    tip: 'El sistema impide automáticamente solapar bloques de 15 minutos entre sí.',
    placement: 'top',
    icon: CalendarDays,
  },
  {
    id: 'derivaciones',
    section: 'derivaciones',
    target: '[data-tour="section-stage"]',
    targetLabel: 'Seguimiento a Dentalink',
    shortLabel: 'Derivaciones',
    eyebrow: 'Módulo 4 · Seguimiento Presencial',
    title: 'Controla qué pacientes pasan a consulta presencial',
    summary:
      'Organiza el paso desde la videollamada SAV hacia tu consulta física en Edificio Espacio Parque.',
    highlights: [
      'Actualiza el estado entre «Sin derivación», «Pendiente presencial» y «Derivada a Dentalink».',
      'Se ordenan de la más reciente a la más antigua e incluyen buscador y respaldo offline.',
    ],
    tip: 'Ideal para hacer seguimiento cercano a pacientes con ansiedad antes de su primera visita física.',
    placement: 'top',
    icon: ArrowRight,
  },
  {
    id: 'blog',
    section: 'contenidos',
    target: '[data-tour="blog-editor"]',
    targetLabel: 'Editor de Artículos del Blog',
    shortLabel: 'Blog',
    eyebrow: 'Módulo 5 · Educación sin Miedo',
    title: 'Redacta artículos con imágenes WebP y autoguardado',
    summary:
      'Crea artículos educativos para posicionamiento SEO y acompañamiento de pacientes, con vista previa real antes de publicar.',
    highlights: [
      'Sube portada e imágenes dentro del texto: se comprimen automáticamente a WebP ligero.',
      'Mientras escribes se guarda automáticamente un borrador local para que nunca pierdas tu avance.',
    ],
    tip: 'Si dejas la URL (slug) vacía, se genera automáticamente desde el título sin tildes.',
    placement: 'right',
    icon: FileText,
  },
  {
    id: 'faq',
    section: 'faq',
    target: '[data-tour="section-stage"]',
    targetLabel: 'Gestor de Preguntas Frecuentes',
    shortLabel: 'FAQ',
    eyebrow: 'Módulo 6 · Dudas Frecuentes',
    title: 'Responde dudas públicas al instante',
    summary:
      'Agrega, edita, ordena u oculta preguntas frecuentes que aparecen en /faq sin depender de código.',
    highlights: [
      'Clasifica por categoría y define el orden exacto de aparición.',
      'Incluye autoguardado local si sales a mitad de redacción.',
    ],
    tip: 'El buscador público encuentra coincidencias aunque el paciente escriba sin tildes.',
    placement: 'top',
    icon: HelpCircle,
  },
  {
    id: 'recursos',
    section: 'recursos',
    target: '[data-tour="section-stage"]',
    targetLabel: 'Guías para pacientes (PDF CADO)',
    shortLabel: 'Guías PDF',
    eyebrow: 'Módulo 7 · Biblioteca Clínica',
    title: 'Crea guías en texto y genera PDFs con identidad CADO',
    summary:
      'Redacta indicaciones postoperatorias o de autocuidado y el sistema genera automáticamente un PDF oficial con logo, colores y contacto de CADO.',
    highlights: [
      'Si cierras el editor sin terminar, tu borrador queda guardado automáticamente para retomarlo en un clic.',
      'Toda guía nueva o editada queda privada hasta que la previsualices y confirmes «Revisar y publicar».',
    ],
    tip: 'Las guías publicadas aparecen de inmediato en «Guía para pacientes» en la barra de navegación.',
    placement: 'top',
    icon: BookOpen,
  },
  {
    id: 'testimonios',
    section: 'testimonios',
    target: '[data-tour="section-stage"]',
    targetLabel: 'Gestor de Testimonios',
    shortLabel: 'Testimonios',
    eyebrow: 'Módulo 8 · Confianza Real',
    title: 'Sube capturas de reseñas con compresión WebP automática',
    summary:
      'Arrastra capturas de Google (PNG, JPG, WebP, AVIF, GIF o TIFF hasta 5 MB): la plataforma elimina metadatos EXIF y las convierte a WebP optimizado.',
    highlights: [
      'Puedes guardar como borrador o publicar directo en la portada en un solo clic.',
      'Edita el título o transcripción en cualquier momento sin volver a subir la captura.',
    ],
    tip: 'También autoguarda el título y transcripción si cambias de vista antes de subir la imagen.',
    placement: 'top',
    icon: MessageCircle,
  },
  {
    id: 'integraciones',
    section: 'integraciones',
    target: '[data-tour="section-stage"]',
    targetLabel: 'Integración Google Calendar & Meet',
    shortLabel: 'Google',
    eyebrow: 'Módulo 9 · Videollamadas Automáticas',
    title: 'Conecta tu Google Calendar para crear salas Meet',
    summary:
      'Vincula tu cuenta de Google para que cada nueva reserva SAV agende automáticamente el evento y envíe el enlace de Google Meet al paciente.',
    highlights: [
      'Usa «Reintentar sincronización pendiente» si alguna cita quedó en espera por un corte externo.',
      'Puedes re-conectar o desvincular tu cuenta en cualquier momento.',
    ],
    tip: '¡Recorrido completado! Ya dominas toda la Intranet Clínica de CADO.',
    placement: 'top',
    icon: Video,
  },
];

interface SpotlightBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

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
  const [box, setBox] = useState<SpotlightBox | null>(null);
  const [viewport, setViewport] = useState({ width: 1280, height: 800 });
  const cardRef = useRef<HTMLDivElement>(null);

  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const Icon = step.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const progress = Math.round(((stepIndex + 1) / TOUR_STEPS.length) * 100);

  const measureTarget = useCallback((selector: string, scroll: boolean): boolean => {
    if (typeof window === 'undefined') return false;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    setViewport({ width: vw, height: vh });

    const el = document.querySelector(selector) as HTMLElement | null;
    if (!el) {
      setBox(null);
      return false;
    }

    if (scroll) {
      const rectBefore = el.getBoundingClientRect();
      const tall = rectBefore.height > vh * 0.6;
      el.scrollIntoView({
        behavior: 'smooth',
        block: tall ? 'start' : 'center',
        inline: 'nearest',
      });
    }

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setBox(null);
      return false;
    }

    const pad = 8;
    const top = Math.max(8, rect.top - pad);
    const left = Math.max(8, rect.left - pad);
    const right = Math.min(vw - 8, rect.right + pad);
    const bottom = Math.min(vh - 8, rect.bottom + pad);
    setBox({
      top,
      left,
      width: Math.max(40, right - left),
      height: Math.max(36, Math.min(bottom - top, vh * 0.56)),
    });
    return true;
  }, []);

  useEffect(() => {
    if (!open) return;
    setStepIndex(0);
  }, [open]);

  // Al cambiar de paso: navegar a la sección real y esperar a que monte el elemento target
  useEffect(() => {
    if (!open) return;
    onNavigateSection(step.section);
    setBox(null);

    let cancelled = false;
    let attempts = 0;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    let pollTimer: ReturnType<typeof setTimeout> | undefined;

    const locate = () => {
      if (cancelled) return;
      const found = measureTarget(step.target, attempts === 0);
      if (found) {
        // Volver a medir tras completarse el scroll suave
        settleTimer = setTimeout(() => {
          if (!cancelled) measureTarget(step.target, false);
        }, 360);
        return;
      }
      if (attempts < 18) {
        attempts += 1;
        pollTimer = setTimeout(locate, 90);
      }
    };

    const raf = requestAnimationFrame(locate);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      clearTimeout(pollTimer);
      clearTimeout(settleTimer);
    };
  }, [open, step.section, step.target, stepIndex, onNavigateSection, measureTarget]);

  // Recalcular spotlight ante scroll o resize
  useEffect(() => {
    if (!open) return;
    const onMove = () => measureTarget(step.target, false);
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    return () => {
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, step.target, measureTarget]);

  // Teclado accesible
  useEffect(() => {
    if (!open) return;
    cardRef.current?.focus({ preventScroll: true });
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

  // Cálculo inteligente de posición del popover flotante (nunca tapa el target ni se sale de pantalla)
  const isMobile = viewport.width < 768;
  const cardWidth = isMobile ? viewport.width - 24 : 430;
  const estimatedHeight = 420;
  const gap = 16;

  let cardStyle: React.CSSProperties;
  if (isMobile || !box) {
    cardStyle = isMobile
      ? { left: 12, right: 12, bottom: 12, maxHeight: '62vh' }
      : {
          right: 24,
          bottom: 24,
          width: cardWidth,
          maxHeight: 'calc(100vh - 48px)',
        };
  } else {
    const spaceRight = viewport.width - (box.left + box.width);
    const spaceLeft = box.left;
    const spaceBottom = viewport.height - (box.top + box.height);
    const spaceTop = box.top;

    let top = 20;
    let left = 20;

    if (step.placement === 'right' && spaceRight >= cardWidth + gap + 12) {
      left = box.left + box.width + gap;
      top = Math.min(Math.max(16, box.top), viewport.height - estimatedHeight - 16);
    } else if (step.placement === 'left' && spaceLeft >= cardWidth + gap + 12) {
      left = box.left - cardWidth - gap;
      top = Math.min(Math.max(16, box.top), viewport.height - estimatedHeight - 16);
    } else if (spaceBottom >= 290) {
      top = box.top + box.height + gap;
      left = Math.min(Math.max(16, box.left), viewport.width - cardWidth - 16);
    } else if (spaceTop >= 290) {
      top = Math.max(16, box.top - estimatedHeight - gap);
      left = Math.min(Math.max(16, box.left), viewport.width - cardWidth - 16);
    } else if (spaceRight >= cardWidth + gap) {
      left = box.left + box.width + gap;
      top = Math.max(16, viewport.height - estimatedHeight - 20);
    } else {
      // Anclado en esquina inferior derecha cuando el módulo ocupa toda la pantalla
      left = Math.max(16, viewport.width - cardWidth - 24);
      top = Math.max(16, viewport.height - estimatedHeight - 24);
    }

    cardStyle = {
      top: Math.max(16, top),
      left: Math.max(16, left),
      width: cardWidth,
      maxHeight: 'calc(100vh - 32px)',
    };
  }

  return (
    <div className="fixed inset-0 z-50 pointer-events-none" role="presentation">
      {/* CAPA OSCURA CON RECORTE TRANSPARENTE REAL (SPOTLIGHT SVG) */}
      <svg
        className="pointer-events-auto fixed inset-0 h-full w-full"
        width={viewport.width}
        height={viewport.height}
        onClick={() => onClose(false)}
        aria-hidden="true"
      >
        <defs>
          <mask id="cado-tour-spotlight-mask">
            <rect width="100%" height="100%" fill="white" />
            {box && (
              <rect
                x={box.left}
                y={box.top}
                width={box.width}
                height={box.height}
                rx={18}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(42, 29, 38, 0.56)"
          mask="url(#cado-tour-spotlight-mask)"
        />
      </svg>

      {/* ANILLO LUMINOSO MAGENTA SOBRE EL ELEMENTO REAL */}
      {box && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-[18px] border-2 border-[#A14B92] shadow-[0_0_0_5px_rgba(161,75,146,0.25),0_12px_40px_rgba(161,75,146,0.28)] transition-all duration-300"
          style={{
            top: box.top,
            left: box.left,
            width: box.width,
            height: box.height,
          }}
        >
          <span className="absolute -top-3.5 left-4 inline-flex items-center gap-1 rounded-full bg-[#A14B92] px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-sm">
            <Crosshair className="h-3 w-3" />
            {step.targetLabel}
          </span>
        </div>
      )}

      {/* TARJETA FLOTANTE ANCLADA AL MÓDULO */}
      <div
        ref={cardRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cado-admin-tour-title"
        style={cardStyle}
        className="pointer-events-auto fixed flex flex-col overflow-hidden rounded-[1.6rem] border border-[#E5D3E2] bg-white shadow-[0_24px_70px_rgba(42,29,38,0.34)] outline-none transition-all duration-300"
      >
        {/* Franja superior bicolor CADO */}
        <div className="flex h-1.5 w-full shrink-0">
          <div className="w-[65%] bg-[#513D49]" />
          <div className="w-[35%] bg-[#A14B92]" />
        </div>

        {/* Cabecera */}
        <div className="border-b border-[#E2E7E7] bg-gradient-to-br from-[#F8EFF6] via-white to-[#F6F8F8] px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#A14B92] text-white shadow-xs">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#8A3D7D] ring-1 ring-[#E5D3E2]">
                    <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                    {step.eyebrow}
                  </span>
                  <span className="text-[11px] font-semibold text-[#665D66]">
                    {stepIndex + 1}/{TOUR_STEPS.length}
                  </span>
                </div>
                <h2
                  id="cado-admin-tour-title"
                  className="mt-1 font-title text-xl font-semibold leading-snug text-[#513D49]"
                >
                  {isFirst && doctorName ? `Hola, ${doctorName}` : step.title}
                </h2>
                {isFirst && doctorName && (
                  <p className="text-[11px] font-semibold text-[#8A3D7D]">{step.title}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onClose(false)}
              aria-label="Cerrar tour guiado"
              className="rounded-lg border border-[#E2E7E7] bg-white p-1.5 text-[#665D66] transition hover:bg-[#F8EFF6] hover:text-[#513D49]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E5D3E2]/70">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#513D49] to-[#A14B92] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Cuerpo */}
        <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
          <p className="text-xs leading-6 text-[#3B3138]">{step.summary}</p>

          <ul className="space-y-2 rounded-xl border border-[#E2E7E7] bg-[#F6F8F8] p-3.5">
            {step.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2 text-xs leading-5 text-[#513D49]">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A14B92]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="flex items-start gap-2.5 rounded-xl border border-[#E5D3E2] bg-[#F8EFF6] p-3 text-[11px] leading-5 text-[#513D49]">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#A14B92]" aria-hidden="true" />
            <span>
              <strong className="text-[#8A3D7D]">Consejo:</strong> {step.tip}
            </span>
          </div>

          {/* Saltos directos por módulo */}
          <div className="flex flex-wrap gap-1">
            {TOUR_STEPS.map((item, idx) => {
              const active = idx === stepIndex;
              const done = idx < stepIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStepIndex(idx)}
                  aria-current={active ? 'step' : undefined}
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                    active
                      ? 'bg-[#A14B92] text-white'
                      : done
                        ? 'bg-[#F8EFF6] text-[#8A3D7D] hover:bg-[#E5D3E2]'
                        : 'bg-[#F6F8F8] text-[#665D66] hover:bg-[#E2E7E7]'
                  }`}
                >
                  {idx + 1}. {item.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Controles */}
        <div className="flex items-center justify-between gap-2 border-t border-[#E2E7E7] bg-[#F6F8F8] px-5 py-3">
          <button
            type="button"
            onClick={() => onClose(false)}
            className="text-[11px] font-semibold text-[#665D66] hover:text-[#513D49] hover:underline"
          >
            Salir
          </button>
          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                className="btn-cado-secondary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Anterior</span>
              </button>
            )}
            {isLast ? (
              <button
                type="button"
                onClick={() => onClose(true)}
                className="btn-cado-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Finalizar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIndex((prev) => Math.min(TOUR_STEPS.length - 1, prev + 1))}
                className="btn-cado-primary inline-flex items-center gap-1 rounded-xl px-4 py-1.5 text-xs font-semibold"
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
