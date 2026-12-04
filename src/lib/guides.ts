import "server-only";
import { getServerDatabase } from "./server-db";
import { AccessError } from "./doctor-auth";
import { generateGuidePdf, type GuideDocument } from "./guide-pdf";
import { createHash } from "node:crypto";
import { CLINIC } from "./clinic";

function currentGuideAddress(text: string) {
  return text.replace(/Vivar #1500, oficina 205(?:, Edificio Espacio Parque)?/gi, CLINIC.streetAddress);
}

const MAX_RENDERED_CACHE = 64;
const rendered = new Map<string, Awaited<ReturnType<typeof generateGuidePdf>>>();
const inflight = new Map<string, Promise<Awaited<ReturnType<typeof generateGuidePdf>>>>();

export async function renderGuide(guide: GuideDocument) {
  const key = createHash("sha256").update(JSON.stringify(guide)).digest("hex");
  const cached = rendered.get(key);
  if (cached) {
    // Promover a más reciente (LRU)
    rendered.delete(key);
    rendered.set(key, cached);
    return cached;
  }
  const existing = inflight.get(key);
  if (existing) return existing;

  const task = generateGuidePdf(guide)
    .then((result) => {
      if (rendered.size >= MAX_RENDERED_CACHE) {
        const oldest = rendered.keys().next().value;
        if (oldest) rendered.delete(oldest);
      }
      rendered.set(key, result);
      return result;
    })
    .finally(() => {
      inflight.delete(key);
    });
  inflight.set(key, task);
  return task;
}

function normalizeGuideRow(row: Record<string, unknown>): GuideDocument | null {
  if (
    typeof row.slug !== "string" ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug) ||
    typeof row.descripcion !== "string" ||
    !Array.isArray(row.contenido) ||
    !row.contenido.every(
      (section: unknown) =>
        Boolean(section) &&
        typeof section === "object" &&
        typeof (section as { heading?: unknown }).heading === "string" &&
        Array.isArray((section as { points?: unknown }).points) &&
        (section as { points: unknown[] }).points.every((point) => typeof point === "string"),
    )
  ) {
    return null;
  }
  const guide = row as unknown as GuideDocument;
  return {
    ...guide,
    descripcion: currentGuideAddress(guide.descripcion),
    contenido: guide.contenido.map(section => ({
      heading: currentGuideAddress(section.heading),
      points: section.points.map(currentGuideAddress),
    })),
  };
}

export async function readGuides(admin = false): Promise<GuideDocument[]> {
  let query = getServerDatabase().from("guias_clinicas")
    .select("id,slug,titulo,categoria,descripcion,contenido,activo,revisado_en")
    .order("created_at")
    .limit(200);
  if (!admin) query = query.eq("activo", true).not("revisado_en", "is", null);
  const { data, error } = await query;
  if (error) throw new AccessError(503, "No se pudo cargar la biblioteca. Intenta de nuevo.");
  return (data || [])
    .map(row => normalizeGuideRow(row as Record<string, unknown>))
    .filter((guide): guide is GuideDocument => guide !== null);
}

export async function findGuide(slug: string, admin = false) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 120)
    throw new AccessError(404, "Guía no disponible.");
  let query = getServerDatabase().from("guias_clinicas")
    .select("id,slug,titulo,categoria,descripcion,contenido,activo,revisado_en")
    .eq("slug", slug)
    .limit(1);
  if (!admin) query = query.eq("activo", true).not("revisado_en", "is", null);
  const { data, error } = await query;
  if (error) throw new AccessError(503, "No se pudo cargar la biblioteca. Intenta de nuevo.");
  const rows = Array.isArray(data) ? data : data ? [data] : [];
  const raw = rows.find((item) => (item as Record<string, unknown>)?.slug === slug);
  const guide = raw ? normalizeGuideRow(raw as Record<string, unknown>) : null;
  if (!guide) throw new AccessError(404, "Guía no disponible.");
  return guide;
}
export function guideFileName(guide: GuideDocument) { return `CADO_${guide.slug}.pdf`; }
