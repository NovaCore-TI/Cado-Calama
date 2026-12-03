import "server-only";
import { getServerDatabase } from "./server-db";
import { AccessError } from "./doctor-auth";
import { generateGuidePdf, type GuideDocument } from "./guide-pdf";
import { createHash } from "node:crypto";
import { CLINIC } from "./clinic";

function currentGuideAddress(text: string) {
  return text.replace(/Vivar #1500, oficina 205(?:, Edificio Espacio Parque)?/gi, CLINIC.streetAddress);
}

const rendered = new Map<string, Awaited<ReturnType<typeof generateGuidePdf>>>();
export async function renderGuide(guide: GuideDocument) {
  const key = createHash("sha256").update(JSON.stringify(guide)).digest("hex");
  if (rendered.has(key)) return rendered.get(key)!;
  const result = await generateGuidePdf(guide);
  if (rendered.size >= 12) rendered.delete(rendered.keys().next().value!);
  rendered.set(key, result);
  return result;
}
export async function readGuides(admin = false): Promise<GuideDocument[]> {
  let query = getServerDatabase().from("guias_clinicas")
    .select("id,slug,titulo,categoria,descripcion,contenido,activo,revisado_en").order("created_at");
  if (!admin) query = query.eq("activo", true).not("revisado_en", "is", null);
  const { data, error } = await query;
  if (error) throw new AccessError(503, "No se pudo cargar la biblioteca. Intenta de nuevo.");
  return (data || []).filter((row): row is GuideDocument =>
    typeof row.slug === "string" &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug) &&
    typeof row.descripcion === "string" &&
    Array.isArray(row.contenido) &&
    row.contenido.every(
      (section: unknown) =>
        Boolean(section) &&
        typeof section === "object" &&
        typeof (section as { heading?: unknown }).heading === "string" &&
        Array.isArray((section as { points?: unknown }).points) &&
        (section as { points: unknown[] }).points.every((point) => typeof point === "string"),
    ),
  ).map(guide => ({
    ...guide,
    descripcion: currentGuideAddress(guide.descripcion),
    contenido: guide.contenido.map(section => ({
      heading: currentGuideAddress(section.heading),
      points: section.points.map(currentGuideAddress),
    })),
  }));
}
export async function findGuide(slug: string, admin = false) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 120)
    throw new AccessError(404, "Guía no disponible.");
  const guide = (await readGuides(admin)).find(row => row.slug === slug);
  if (!guide) throw new AccessError(404, "Guía no disponible.");
  return guide;
}
export function guideFileName(guide: GuideDocument) { return `CADO_${guide.slug}.pdf`; }
