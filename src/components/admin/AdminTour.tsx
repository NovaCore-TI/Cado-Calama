'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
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

export type Placement = 'right' | 'bottom' | 'top' | 'left';

export interface SpotlightBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface TourCardLayout {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

/**
 * Calcula una posición garantizada dentro del viewport para la tarjeta del Tour.
 * Invariante: left >= margin, left + width <= vw - margin, top >= margin y top + maxHeight <= vh - margin,
 * de modo que el footer con los botones «Anterior / Siguiente» nunca quede recortado fuera de pantalla.
 */
export function computeTourCardLayout(
  viewport: { width: number; height: number },
  box: SpotlightBox | null,
  measuredHeight: number,
  placement: Placement,
): TourCardLayout {
  const vw = Math.max(320, viewport.width);
  const vh = Math.max(420, viewport.height);
  const isCompactViewport = vw < 768 || vh < 600;
  const margin = isCompactViewport ? 10 : 16;
  const gap = 14;

  // En móvil o pantallas bajas, anclar siempre abajo (dock) dejando la parte superior libre para el spotlight.
  if (isCompactViewport) {
    const width = Math.max(280, vw - margin * 2);
    const maxHeight = Math.max(220, Math.min(Math.round(vh * 0.54), vh - margin * 2));
    const effectiveH = Math.min(Math.max(measuredHeight, 240), maxHeight);
    const top = Math.max(margin, vh - effectiveH - margin);
    return {
      top,
      left: margin,
      width,
      maxHeight: Math.max(200, vh - top - margin),
    };
  }

  const width = Math.min(392, vw - margin * 2);
  const idealMaxH = Math.min(430, vh - margin * 2);
  const cardH = Math.min(Math.max(measuredHeight || 340, 260), idealMaxH);

  const clampLeft = (value: number) => Math.max(margin, Math.min(value, vw - width - margin));
  const clampTop = (value: number) => Math.max(margin, Math.min(value, vh - cardH - margin));

  if (!box) {
    const top = clampTop(vh - cardH - margin);
    return {
      top,
      left: clampLeft(vw - width - margin),
      width,
      maxHeight: Math.max(220, vh - top - margin),
    };
  }

  const spaceRight = vw - (box.left + box.width) - gap - margin;
  const spaceLeft = box.left - gap - margin;
  const spaceBottom = vh - (box.top + box.height) - gap - margin;
  const spaceTop = box.top - gap - margin;

  const tryPlace = (side: Placement): { top: number; left: number } | null => {
    if (side === 'right' && spaceRight >= width) {
      return { left: box.left + box.width + gap, top: clampTop(box.top) };
    }
    if (side === 'left' && spaceLeft >= width) {
      return { left: box.left - width - gap, top: clampTop(box.top) };
    }
    if (side === 'bottom' && spaceBottom >= cardH) {
      return { left: clampLeft(box.left), top: box.top + box.height + gap };
    }
    if (side === 'top' && spaceTop >= cardH) {
      return { left: clampLeft(box.left), top: box.top - cardH - gap };
    }
    return null;
  };

  const order: Placement[] = [
    placement,
    ...(['right', 'left', 'bottom', 'top'] as Placement[]).filter((p) => p !== placement),
  ];

  let chosen: { top: number; left: number } | null = null;
  for (const side of order) {
    chosen = tryPlace(side);
    if (chosen) break;
  }

  // Fallback seguro: esquina inferior derecha, siempre 100% dentro del viewport.
  if (!chosen) {
    chosen = {
      left: clampLeft(vw - width - margin),
      top: clampTop(vh - cardH - margin),
    };
  }

  const finalLeft = clampLeft(chosen.left);
  const finalTop = clampTop(chosen.top);
  const maxHeight = Math.max(220, Math.min(idealMaxH, vh - finalTop - margin));

  return {
    top: finalTop,
    left: finalLeft,
    width,
    maxHeight,
  };
}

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
    eyebrow: 'Paso 1 · Navegación',
    title: 'Accede a los 9 módulos de tu Intranet',
    summary:
      'Desde esta barra lateral saltas en un clic entre citas SAV, horarios, derivaciones, blog, FAQ, guías PDF, testimonios y Google Calendar.',
    highlights: [
      'El contador junto a «Orientaciones» muestra tus citas programadas activas.',
      'Sesión aislada por profesional: solo ves tus citas, horarios y Google Calendar.',
    ],
    tip: 'Usa «Siguiente» o las flechas ← y → del teclado para recorrer cada módulo real.',
    placement: 'right',
    icon: Compass,
  },
  {
    id: 'realtime',
    section: 'resumen',
    target: '[data-tour="realtime-bar"]',
    targetLabel: 'Controles en vivo',
    shortLabel: 'En vivo',
    eyebrow: 'Paso 2 · Tiempo real',
    title: 'Sincronización en vivo y actualización',
    summary:
      'El indicador «En vivo» confirma que nuevas reservas y cambios llegan automáticamente sin recargar la página.',
    highlights: [
      '«Actualizar vista» fuerza una lectura fresca al instante.',
      'Puedes reabrir este «Tour guiado» desde aquí cuando lo necesites.',
    ],
    tip: 'Ante un microcorte de internet, tu sesión no se cierra y tus borradores quedan a salvo.',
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
    title: 'Pulso diario de tu consulta',
    summary:
      'Visualiza en segundos tus orientaciones programadas, realizadas, derivaciones a Dentalink y bloques virtuales disponibles.',
    highlights: [
      'Detecta de inmediato si te quedan pocos horarios abiertos para la semana.',
      'Debajo verás tus próximas citas con acceso directo a ficha y Google Meet.',
    ],
    tip: 'Ideal para revisar en 10 segundos antes de comenzar tu jornada vespertina.',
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
    title: 'Fichas, Test de Confort y cierre de citas',
    summary:
      'Gestiona las videollamadas SAV de 15 minutos separadas en «Por atender» e «Historial».',
    highlights: [
      'Abre la ficha completa para ver nivel de temor, pausas mandibulares y señal de parada.',
      'Entra directo a Google Meet y al terminar marca «Realizada», «No asistió» o «Cancelada».',
    ],
    tip: 'Al cerrar una cita el panel pide confirmación y la ordena automáticamente en el Historial.',
    placement: 'right',
    icon: Users,
  },
  {
    id: 'disponibilidad-rapida',
    section: 'disponibilidad',
    target: '[data-tour="disponibilidad-actions"]',
    targetLabel: 'Generar semana estándar',
    shortLabel: 'Semana',
    eyebrow: 'Módulo 3 · Agenda Rápida',
    title: 'Habilita la semana estándar en un clic',
    summary:
      'Crea automáticamente los bloques vespertinos de lunes a sábado (19:00 a 19:45) sin duplicar horarios ni tocar citas existentes.',
    highlights: [
      'Respeta días bloqueados y horas pasadas en horario de Chile.',
      'Se publican al instante en /agendar para los pacientes.',
    ],
    tip: 'Presiónalo al inicio de cada semana para abrir tu agenda en segundos.',
    placement: 'bottom',
    icon: Zap,
  },
  {
    id: 'disponibilidad-manual',
    section: 'disponibilidad',
    target: '[data-tour="disponibilidad-manual"]',
    targetLabel: 'Bloques manuales y bloqueos',
    shortLabel: 'Horarios',
    eyebrow: 'Módulo 3 · Control Fino',
    title: 'Agrega horas específicas o bloquea días',
    summary:
      'Habilita bloques en cualquier horario (pasos de 5 minutos, hasta 23:45) dentro de los próximos 30 días o bloquea feriados completos.',
    highlights: [
      'Evita automáticamente solapar bloques de 15 minutos con otras citas.',
      'Bloquear una fecha impide nuevas reservas sin afectar las ya confirmadas.',
    ],
    tip: 'Perfecto para abrir horas extraordinarias o ausencias puntuales.',
    placement: 'top',
    icon: CalendarDays,
  },
  {
    id: 'derivaciones',
    section: 'derivaciones',
    target: '[data-tour="section-stage"]',
    targetLabel: 'Derivaciones a Dentalink',
    shortLabel: 'Derivaciones',
    eyebrow: 'Módulo 4 · Seguimiento Presencial',
    title: 'Control de continuidad hacia consulta física',
    summary:
      'Registra qué pacientes orientados por videollamada avanzan hacia atención presencial en Edificio Espacio Parque.',
    highlights: [
      'Cambia el estado entre «Sin derivación», «Pendiente presencial» y «Derivada a Dentalink».',
      'Ordenadas de más reciente a más antigua con buscador y respaldo offline.',
    ],
    tip: 'Útil para dar seguimiento cercano a pacientes con ansiedad antes de su visita.',
    placement: 'right',
    icon: ArrowRight,
  },
  {
    id: 'blog',
    section: 'contenidos',
    target: '[data-tour="blog-editor"]',
    targetLabel: 'Editor de Artículos del Blog',
    shortLabel: 'Blog',
    eyebrow: 'Módulo 5 · Educación sin Miedo',
    title: 'Artículos con imágenes WebP y autoguardado',
    summary:
      'Redacta contenido educativo con portada e imágenes internas (PNG, JPG, WebP, AVIF, GIF, TIFF hasta 5 MB) comprimidas automáticamente a WebP.',
    highlights: [
      'Autoguardado local continuo: si cierras o recargas, recuperas tu borrador en 1 clic.',
      'Previsualiza exactamente cómo lo verán los pacientes antes de publicar.',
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
    title: 'Actualiza /faq en tiempo real',
    summary:
      'Agrega, edita, ordena u oculta preguntas frecuentes del sitio público con autoguardado local automático.',
    highlights: [
      'Organiza por categoría y número de orden.',
      'El buscador público encuentra coincidencias sin depender de tildes.',
    ],
    tip: 'Agrega aquí las dudas que más se repiten por WhatsApp para ahorrar tiempo.',
    placement: 'right',
    icon: HelpCircle,
  },
  {
    id: 'recursos',
    section: 'recursos',
    target: '[data-tour="section-stage"]',
    targetLabel: 'Guías para pacientes (PDF CADO)',
    shortLabel: 'Guías PDF',
    eyebrow: 'Módulo 7 · Biblioteca Clínica',
    title: 'Genera guías PDF con identidad de CADO',
    summary:
      'Redacta indicaciones en texto simple y el sistema arma el PDF oficial con logo, colores, contacto y accesibilidad.',
    highlights: [
      'Si cierras el editor a mitad de camino, tu borrador queda guardado automáticamente.',
      'Toda guía nueva o editada queda privada hasta confirmar «Revisar y publicar».',
    ],
    tip: 'Se muestran al instante en «Guía para pacientes» en la barra superior del sitio.',
    placement: 'right',
    icon: BookOpen,
  },
  {
    id: 'testimonios',
    section: 'testimonios',
    target: '[data-tour="section-stage"]',
    targetLabel: 'Gestor de Testimonios',
    shortLabel: 'Testimonios',
    eyebrow: 'Módulo 8 · Confianza Real',
    title: 'Reseñas con Drag & Drop y WebP automático',
    summary:
      'Arrastra capturas de Google (PNG, JPG, WebP, AVIF, GIF o TIFF hasta 5 MB): se elimina EXIF y se convierten a WebP ligero.',
    highlights: [
      'Guarda como borrador o publica directo en la portada en un clic.',
      'Edita título o transcripción sin volver a subir la imagen.',
    ],
    tip: 'Incluye filtros, buscador y autoguardado local de textos.',
    placement: 'right',
    icon: MessageCircle,
  },
  {
    id: 'integraciones',
    section: 'integraciones',
    target: '[data-tour="section-stage"]',
    targetLabel: 'Google Calendar & Meet',
    shortLabel: 'Google',
    eyebrow: 'Módulo 9 · Videollamadas',
    title: 'Conecta tu Google Calendar y Google Meet',
    summary:
      'Vincula tu cuenta de Google para crear eventos y salas de Google Meet automáticamente en cada reserva SAV.',
    highlights: [
      '«Reintentar sincronización pendiente» reenvía cualquier cita en espera.',
      'Puedes re-conectar o desvincular tu cuenta en cualquier momento.',
    ],
    tip: '¡Listo! Ya conoces toda la Intranet Clínica de CADO.',
    placement: 'right',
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
  const [box, setBox] = useState<SpotlightBox | null>(null);
  const [viewport, setViewport] = useState({ width: 1280, height: 800 });
  const [cardHeight, setCardHeight] = useState(350);
  const cardRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const Icon = step.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const progress = Math.round(((stepIndex + 1) / TOUR_STEPS.length) * 100);

  const goToStep = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, next));
    setStepIndex(clamped);
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, []);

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

    const isCompact = vw < 768 || vh < 600;
    if (scroll) {
      const rectBefore = el.getBoundingClientRect();
      const tall = rectBefore.height > vh * 0.45 || isCompact;
      el.scrollIntoView({
        behavior: 'auto',
        block: tall ? 'start' : 'center',
        inline: 'nearest',
      });
    }

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setBox(null);
      return false;
    }

    const pad = 6;
    const maxSpotlightBottom = isCompact ? Math.max(140, Math.round(vh * 0.44)) : vh - 16;
    const top = Math.max(8, Math.min(rect.top - pad, maxSpotlightBottom - 44));
    const left = Math.max(8, rect.left - pad);
    const right = Math.min(vw - 8, rect.right + pad);
    const rawBottom = Math.min(maxSpotlightBottom, rect.bottom + pad);
    const maxH = isCompact ? Math.max(44, maxSpotlightBottom - top) : Math.min(rawBottom - top, Math.round(vh * 0.62));

    setBox({
      top,
      left,
      width: Math.max(44, right - left),
      height: Math.max(36, maxH),
    });
    return true;
  }, []);

  // Resetear al paso 0 cada vez que se abre el tour
  useEffect(() => {
    if (!open) return;
    setStepIndex(0);
    if (typeof window !== 'undefined') {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    }
  }, [open]);

  // Medir la altura real de la tarjeta del tour con ResizeObserver para que nunca se recorte
  useEffect(() => {
    if (!open) return;
    const node = cardRef.current;
    if (!node) return;
    const updateSize = () => {
      const h = node.getBoundingClientRect().height;
      if (h > 100) setCardHeight(Math.round(h));
    };
    updateSize();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateSize);
    observer.observe(node);
    return () => observer.disconnect();
  }, [open, stepIndex]);

  // Al cambiar de paso: navegar a la sección real y re-medir incluso cuando cargan chunks dynamic()
  useEffect(() => {
    if (!open) return;
    onNavigateSection(step.section);
    setBox(null);

    let cancelled = false;
    let attempts = 0;
    let pollTimer: ReturnType<typeof setTimeout> | undefined;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;

    const locate = () => {
      if (cancelled) return;
      const found = measureTarget(step.target, true);
      if (found) {
        // Re-medir brevemente después por si un módulo dinámico terminó de hidratar su altura
        settleTimer = setTimeout(() => {
          if (!cancelled) measureTarget(step.target, false);
        }, 280);
        return;
      }
      if (attempts < 25) {
        attempts += 1;
        pollTimer = setTimeout(locate, 80);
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

  // Recalcular spotlight ante resize o scroll de la ventana (ignorando scroll interno de la tarjeta)
  useEffect(() => {
    if (!open) return;
    let frame = 0;
    const schedule = (event?: Event) => {
      if (event?.target instanceof Node && cardRef.current?.contains(event.target)) {
        return;
      }
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        measureTarget(step.target, false);
      });
    };
    const onResize = () => schedule();
    const onScroll = (e: Event) => schedule(e);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, step.target, measureTarget]);

  // Teclado accesible (Escape, ← y →)
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose(false);
      } else if (event.key === 'ArrowRight' && stepIndex < TOUR_STEPS.length - 1) {
        event.preventDefault();
        goToStep(stepIndex + 1);
      } else if (event.key === 'ArrowLeft' && stepIndex > 0) {
        event.preventDefault();
        goToStep(stepIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, stepIndex, onClose, goToStep]);

  if (!open) return null;

  const layout = computeTourCardLayout(viewport, box, cardHeight, step.placement);
  const cardStyle: CSSProperties = {
    top: layout.top,
    left: layout.left,
    width: layout.width,
    maxHeight: layout.maxHeight,
  };

  return (
    <div className="fixed inset-0 z-50 pointer-events-none" role="presentation">
      {/* CAPA OSCURA CON RECORTE TRANSPARENTE REAL (SPOTLIGHT SVG) */}
      <svg
        className="pointer-events-auto fixed inset-0 h-full w-full"
        width={viewport.width}
        height={viewport.height}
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
                rx={16}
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
          className="pointer-events-none fixed rounded-2xl border-2 border-[#A14B92] shadow-[0_0_0_4px_rgba(161,75,146,0.28),0_10px_32px_rgba(161,75,146,0.28)] transition-all duration-200"
          style={{
            top: box.top,
            left: box.left,
            width: box.width,
            height: box.height,
          }}
        >
          <span className="absolute -top-3 left-3 inline-flex max-w-[calc(100%-24px)] items-center gap-1 truncate rounded-full bg-[#A14B92] px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-sm">
            <Crosshair className="h-3 w-3 shrink-0" />
            <span className="truncate">{step.targetLabel}</span>
          </span>
        </div>
      )}

      {/* TARJETA FLOTANTE SIEMPRE 100% DENTRO DEL VIEWPORT */}
      <div
        ref={cardRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cado-admin-tour-title"
        style={cardStyle}
        className="pointer-events-auto fixed flex flex-col overflow-hidden rounded-3xl border border-[#E5D3E2] bg-white shadow-[0_24px_70px_rgba(42,29,38,0.38)] outline-none"
      >
        {/* Franja superior bicolor CADO */}
        <div className="flex h-1.5 w-full shrink-0">
          <div className="w-[65%] bg-[#513D49]" />
          <div className="w-[35%] bg-[#A14B92]" />
        </div>

        {/* Cabecera fija (shrink-0) */}
        <div className="shrink-0 border-b border-[#E2E7E7] bg-gradient-to-br from-[#F8EFF6] via-white to-[#F6F8F8] px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex min-w-0 items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#A14B92] text-white shadow-xs">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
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
                  className="mt-1 font-title text-lg font-semibold leading-snug text-[#513D49] sm:text-xl"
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
              className="shrink-0 rounded-lg border border-[#E2E7E7] bg-white p-1.5 text-[#665D66] transition hover:bg-[#F8EFF6] hover:text-[#513D49]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5D3E2]/70">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#513D49] to-[#A14B92] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Cuerpo desplazable (min-h-0 flex-1 overflow-y-auto) */}
        <div ref={bodyRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3 sm:px-5 sm:py-3.5">
          <p className="text-xs leading-5 text-[#3B3138]">{step.summary}</p>

          <ul className="space-y-1.5 rounded-xl border border-[#E2E7E7] bg-[#F6F8F8] p-3">
            {step.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2 text-xs leading-5 text-[#513D49]">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A14B92]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="flex items-start gap-2 rounded-xl border border-[#E5D3E2] bg-[#F8EFF6] p-2.5 text-[11px] leading-5 text-[#513D49]">
            <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A14B92]" aria-hidden="true" />
            <span>
              <strong className="text-[#8A3D7D]">Consejo:</strong> {step.tip}
            </span>
          </div>

          {/* Saltos directos en una sola fila desplazable horizontalmente (nunca infla el alto) */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {TOUR_STEPS.map((item, idx) => {
              const active = idx === stepIndex;
              const done = idx < stepIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goToStep(idx)}
                  aria-current={active ? 'step' : undefined}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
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

        {/* Controles SIEMPRE visibles y fijos abajo (shrink-0) */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#E2E7E7] bg-[#F6F8F8] px-4 py-2.5 sm:px-5 sm:py-3">
          <button
            type="button"
            onClick={() => onClose(false)}
            className="text-xs font-semibold text-[#665D66] hover:text-[#513D49] hover:underline"
          >
            Salir
          </button>
          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => goToStep(stepIndex - 1)}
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
                onClick={() => goToStep(stepIndex + 1)}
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
