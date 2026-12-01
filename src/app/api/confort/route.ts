import { readDoctorRecords } from "@/lib/doctor-records";
import { parseClinicalPageOptions } from "@/lib/request-body";
import { NextRequest } from "next/server";
import { getServerDatabase } from "@/lib/server-db";
import {
  accessFailure,
  AccessError,
  checkSameOrigin,
  privateJson,
  readJsonBody,
  requireDoctor,
} from "@/lib/doctor-auth";
import { verifyQuestionnaireDraft } from "@/lib/patient-access";
export async function GET(request: NextRequest) {
  try {
    const { doctor } = await requireDoctor(request);
    const page = parseClinicalPageOptions(request.nextUrl.searchParams);
    const data = await readDoctorRecords(doctor.id, "confort", null, page);
    return privateJson({ ok: true, data });
  } catch (error) {
    return accessFailure(error);
  }
}
export async function POST(request: NextRequest) {
  try {
    checkSameOrigin(request);
    const body = await readJsonBody(request);
    if (body.consent !== true || !body.cuestionarioId)
      throw new AccessError(
        400,
        "Se requiere cuestionario y consentimiento explícito.",
      );
    await verifyQuestionnaireDraft(request, body.cuestionarioId);
    const db = getServerDatabase();
    const payload = {
      cuestionario_id: body.cuestionarioId,
      ambiente_preferido:
        body.soundPreference === "silencio" ? "silencio" : "musica_suave",
      solicita_pausas: body.jawBreaks === true,
      desea_acompanante: body.companionAllowed === true,
      senal_pausa: body.handSignalPledge === true,
      explicacion_paso_a_paso: body.explanationStepByStep === true,
      notas: typeof body.notes === "string" ? body.notes.slice(0, 500) : "",
      consent_datos: true,
    };
    const { data, error } = await db
      .from("preferencias_confort")
      .upsert(payload, { onConflict: "cuestionario_id" })
      .select("id")
      .single();
    if (error) throw error;
    return privateJson({ ok: true, syncedToSupabase: true, data });
  } catch (error) {
    return accessFailure(error);
  }
}
