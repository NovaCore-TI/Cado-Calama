import { NextRequest } from "next/server";
import { accessFailure, AccessError, privateJson, readJsonBody, requireDoctor } from "@/lib/doctor-auth";
import { getServerDatabase } from "@/lib/server-db";
import { readGuides, renderGuide, guideFileName } from "@/lib/guides";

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
