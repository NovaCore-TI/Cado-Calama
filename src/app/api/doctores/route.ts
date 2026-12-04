import { NextRequest } from "next/server";
import {
  accessFailure,
  AccessError,
  privateJson,
  readJsonBody,
  requireDoctor,
} from "@/lib/doctor-auth";
import {
  getDoctorGoogleStatus,
  removeDoctorGoogleCredentials,
} from "@/lib/google-tokens-store";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  try {
    const { doctor } = await requireDoctor(request);
    const status = await getDoctorGoogleStatus(doctor.id);
    return privateJson({
      ok: true,
      data: [
        {
          ...doctor,
          google_conectado: status.connected,
          google_email: status.email,
          google_requiere_revinculacion: status.requiresReconnect,
        },
      ],
      count: 1,
    });
  } catch (error) {
    return accessFailure(error);
  }
}
export async function POST(request: NextRequest) {
  try {
    const { doctor } = await requireDoctor(request);
    const body = await readJsonBody<{ action?: unknown; doctorId?: unknown }>(request);
    if (
      body.action !== "desconectar" ||
      (body.doctorId && body.doctorId !== doctor.id)
    )
      throw new AccessError(403, "Operación no autorizada.");
    await removeDoctorGoogleCredentials(doctor.id);
    return privateJson({ ok: true });
  } catch (error) {
    return accessFailure(error);
  }
}
