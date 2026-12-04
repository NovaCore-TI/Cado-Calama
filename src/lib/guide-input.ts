// Validación de las guías que el doctor crea o edita desde el panel (RF-04).
// El doctor escribe texto (título, categoría, descripción y secciones con puntos)
// y el servidor genera el PDF con el diseño de CADO, igual que en las guías actuales.
// No se suben archivos: así no hay PDFs externos que revisar ni límites de tamaño.
import { normalizeSearch } from './text-search';

export const GUIDE_LIMITS = {
  titulo: { min: 5, max: 120 },
  categoria: { min: 3, max: 40 },
  descripcion: { min: 20, max: 400 },
  secciones: { min: 1, max: 8 },
  encabezado: { min: 3, max: 120 },
  puntos: { min: 1, max: 10 },
  punto: { min: 3, max: 400 },
} as const;

export interface GuideInput {
  titulo: string;
  categoria: string;
  descripcion: string;
  contenido: { heading: string; points: string[] }[];
}

export class GuideInputError extends Error {}

const clean = (value: unknown) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '');

function checkLength(value: string, label: string, { min, max }: { min: number; max: number }) {
  if (value.length < min) throw new GuideInputError(`${label}: escribe al menos ${min} caracteres.`);
  if (value.length > max) throw new GuideInputError(`${label}: máximo ${max} caracteres.`);
  return value;
}

/** Limpia y valida lo que envía el panel. Lanza GuideInputError con un mensaje para el doctor. */
export function parseGuideInput(body: Record<string, unknown>): GuideInput {
  const titulo = checkLength(clean(body.titulo), 'Título', GUIDE_LIMITS.titulo);
  const categoria = checkLength(clean(body.categoria), 'Categoría', GUIDE_LIMITS.categoria);
  const descripcion = checkLength(clean(body.descripcion), 'Descripción', GUIDE_LIMITS.descripcion);
  if (!Array.isArray(body.contenido)) throw new GuideInputError('Agrega al menos una sección.');
  const contenido = body.contenido.map((raw, index) => {
    const section = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
    const n = index + 1;
    const heading = checkLength(clean(section.heading), `Sección ${n}, título`, GUIDE_LIMITS.encabezado);
    // Los puntos vacíos se ignoran: el formulario siempre deja una línea en blanco al final.
    const points = (Array.isArray(section.points) ? section.points : []).map(clean).filter(Boolean);
    if (points.length < GUIDE_LIMITS.puntos.min) throw new GuideInputError(`Sección ${n}: agrega al menos un punto.`);
    if (points.length > GUIDE_LIMITS.puntos.max) throw new GuideInputError(`Sección ${n}: máximo ${GUIDE_LIMITS.puntos.max} puntos.`);
    points.forEach((point, i) => checkLength(point, `Sección ${n}, punto ${i + 1}`, GUIDE_LIMITS.punto));
    return { heading, points };
  });
  if (contenido.length < GUIDE_LIMITS.secciones.min) throw new GuideInputError('Agrega al menos una sección.');
  if (contenido.length > GUIDE_LIMITS.secciones.max) throw new GuideInputError(`Máximo ${GUIDE_LIMITS.secciones.max} secciones.`);
  return { titulo, categoria, descripcion, contenido };
}

/** "Cuidados después de una limpieza" → "guia-cuidados-despues-de-una-limpieza". */
export function guideSlugFromTitle(titulo: string): string {
  const base = normalizeSearch(titulo)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
  const slug = base.startsWith('guia') ? base : `guia-${base}`;
  return slug === 'guia-' ? 'guia' : slug;
}

/** Si el slug ya existe, agrega -2, -3… para no pisar otra guía. */
export function uniqueGuideSlug(base: string, taken: readonly string[]): string {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  for (let n = 2; ; n++) if (!used.has(`${base}-${n}`)) return `${base}-${n}`;
}
