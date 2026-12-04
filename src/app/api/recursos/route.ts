import { NextRequest } from "next/server";
import { accessFailure, AccessError, privateJson, readJsonBody, requireDoctor } from "@/lib/doctor-auth";
import { getServerDatabase } from "@/lib/server-db";
import { readGuides, renderGuide, guideFileName } from "@/lib/guides";
import { GuideInputError, guideSlugFromTitle, parseGuideInput, uniqueGuideSlug } from "@/lib/guide-input";

export async function GET(request: NextRequest) {
  try {
    const admin = request.nextUrl.searchParams.get("admin") === "1";
    if (admin) await requireDoctor(request);
    const guides = await readGuides(admin);
    const data = await Promise.all(guides.map(async guide => {
      const pdf = await renderGuide(guide);
      return { ...guide, fileName: guideFileName(guide), pages: pdf.pages, bytes: pdf.bytes.length };
    }));
    return privateJson({ ok: true, data });
  } catch (error) { return accessFailure(error); }
}
export async function PATCH(request: NextRequest) {
  try {
    const { doctor } = await requireDoctor(request);
    const { id, activo, confirmacionRevision } = await readJsonBody<{
      id?: unknown; activo?: unknown; confirmacionRevision?: unknown;
    }>(request);
    if (typeof id !== "string" || typeof activo !== "boolean" || (activo && confirmacionRevision !== true))
      throw new AccessError(400, "Confirma la revisión del documento antes de publicarlo.");
    const db = getServerDatabase();
    const { data, error } = await db.from("guias_clinicas")
      .update(activo ? { activo, revisado_por: doctor.id, revisado_en: new Date().toISOString() } : { activo })
      .eq("id", id).not("slug", "is", null).select("id,slug").maybeSingle();
    if (error) throw error;
    if (!data) throw new AccessError(404, "Guía no disponible.");
    try {
      await db.from("logs_auditoria").insert({
        usuario_id: doctor.id,
        accion: activo ? "GUIA_PUBLICADA" : "GUIA_RETIRADA",
        entidad: "guias_clinicas",
        entidad_id: data.id,
        detalle: JSON.stringify({ slug: data.slug, activo }),
      });
    } catch {
      console.warn("No se pudo registrar auditoría de publicación de guía.");
    }
    return privateJson({ ok: true });
  } catch (error) { return accessFailure(error); }
}

// Lee y valida el texto de la guía; los errores de validación se muestran al doctor (400).
async function readGuideInput(request: NextRequest) {
  const body = await readJsonBody<Record<string, unknown>>(request);
  try {
    return { body, input: parseGuideInput(body) };
  } catch (error) {
    if (error instanceof GuideInputError) throw new AccessError(400, error.message);
    throw error;
  }
}

async function auditGuide(doctorId: string, accion: string, guideId: string, slug: string) {
  try {
    await getServerDatabase().from("logs_auditoria").insert({
      usuario_id: doctorId, accion, entidad: "guias_clinicas", entidad_id: guideId, detalle: JSON.stringify({ slug }),
    });
  } catch {
    console.warn("No se pudo registrar auditoría de la guía.");
  }
}

// Crear una guía nueva desde el panel. Queda como borrador (no publicada) hasta que
// el doctor la revise y confirme la publicación con el flujo que ya existe (PATCH).
export async function POST(request: NextRequest) {
  try {
    const { doctor } = await requireDoctor(request);
    const { input } = await readGuideInput(request);
    const db = getServerDatabase();
    const base = guideSlugFromTitle(input.titulo);
    const { data: existing, error: readError } = await db.from("guias_clinicas").select("slug").like("slug", `${base}%`);
    if (readError) throw readError;
    const slug = uniqueGuideSlug(base, (existing || []).map((row: { slug: string | null }) => row.slug || ""));
    const { data, error } = await db.from("guias_clinicas")
      .insert({ ...input, slug, url_descarga: `/api/recursos/download?id=${slug}`, tamano_kb: 0, activo: false })
      .select("id,slug").single();
    if (error) {
      if (error.code === "23505") throw new AccessError(409, "Ya existe una guía con un título muy parecido. Cambia el título.");
      throw error;
    }
    await auditGuide(doctor.id, "GUIA_CREADA", data.id, data.slug);
    return privateJson({ ok: true, data }, 201);
  } catch (error) { return accessFailure(error); }
}

// Editar el texto de una guía. Si estaba publicada, se retira: el contenido clínico
// cambió y debe volver a revisarse antes de llegar a los pacientes.
export async function PUT(request: NextRequest) {
  try {
    const { doctor } = await requireDoctor(request);
    const { body, input } = await readGuideInput(request);
    if (typeof body.id !== "string" || !body.id) throw new AccessError(400, "Guía no válida.");
    const { data, error } = await getServerDatabase().from("guias_clinicas")
      .update({ ...input, activo: false, revisado_en: null, revisado_por: null })
      .eq("id", body.id).not("slug", "is", null).select("id,slug").maybeSingle();
    if (error) throw error;
    if (!data) throw new AccessError(404, "Guía no disponible.");
    await auditGuide(doctor.id, "GUIA_EDITADA", data.id, data.slug);
    return privateJson({ ok: true, data });
  } catch (error) { return accessFailure(error); }
}
