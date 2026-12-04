export type AutosaveKind = 'blog' | 'guide' | 'faq' | 'testimonial';

export interface BlogAutosaveDraft {
  editingPostId: string | null;
  title: string;
  slug: string;
  category: 'Miedo Dental' | 'Cuidados' | 'Bruxismo' | 'Urgencias';
  excerpt: string;
  content: string;
  coverImage: string;
  coverAlt: string;
  savedAt: string;
}

export interface GuideAutosaveDraft {
  guideId: string | null;
  titulo: string;
  categoria: string;
  descripcion: string;
  sections: { heading: string; pointsText: string }[];
  savedAt: string;
}

export interface FaqAutosaveDraft {
  editingId: number | null;
  categoria: 'miedo' | 'vespertino' | 'dentalink' | 'procedimientos';
  pregunta: string;
  respuesta: string;
  orden: number;
  activo: boolean;
  savedAt: string;
}

export interface TestimonialAutosaveDraft {
  titulo: string;
  texto_alternativo: string;
  source_url: string;
  savedAt: string;
}

export type AutosavePayloadMap = {
  blog: BlogAutosaveDraft;
  guide: GuideAutosaveDraft;
  faq: FaqAutosaveDraft;
  testimonial: TestimonialAutosaveDraft;
};

const PREFIX = 'cado_admin_autosave_v1';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function autosaveKey(doctorId: string | null | undefined, kind: AutosaveKind) {
  const owner = doctorId && doctorId.trim() ? doctorId.trim() : 'staff';
  return `${PREFIX}:${owner}:${kind}`;
}

export function readAutosaveDraft<K extends AutosaveKind>(
  doctorId: string | null | undefined,
  kind: K,
): AutosavePayloadMap[K] | null {
  if (typeof window === 'undefined') return null;
  const key = autosaveKey(doctorId, kind);
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AutosavePayloadMap[K] | null;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.savedAt !== 'string') {
      window.localStorage.removeItem(key);
      return null;
    }
    const age = Date.now() - Date.parse(parsed.savedAt);
    if (!Number.isFinite(age) || age > MAX_AGE_MS) {
      window.localStorage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeAutosaveDraft<K extends AutosaveKind>(
  doctorId: string | null | undefined,
  kind: K,
  draft: Omit<AutosavePayloadMap[K], 'savedAt'>,
): AutosavePayloadMap[K] | null {
  if (typeof window === 'undefined') return null;
  const record = {
    ...draft,
    savedAt: new Date().toISOString(),
  } as AutosavePayloadMap[K];
  try {
    window.localStorage.setItem(autosaveKey(doctorId, kind), JSON.stringify(record));
    return record;
  } catch {
    return null;
  }
}

export function clearAutosaveDraft(
  doctorId: string | null | undefined,
  kind: AutosaveKind,
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(autosaveKey(doctorId, kind));
  } catch {}
}

export function formatAutosaveTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('es-CL', {
      timeZone: 'America/Santiago',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(date);
  } catch {
    return '';
  }
}
