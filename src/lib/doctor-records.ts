import "server-only";
import { getServerDatabase } from "./server-db";
import { AccessError } from "./doctor-auth";

export interface ClinicalPageOptions {
  limit?: number;
  offset?: number;
}

export function parseClinicalPageOptions(
  searchParams: URLSearchParams,
): ClinicalPageOptions | undefined {
  const rawLimit = searchParams.get("limit");
  const rawOffset = searchParams.get("offset");
  if (rawLimit === null && rawOffset === null) return undefined;
  const limit = rawLimit === null ? 200 : Number(rawLimit);
  const offset = rawOffset === null ? 0 : Number(rawOffset);
  if (
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 200 ||
    !Number.isSafeInteger(offset) ||
    offset < 0
  ) {
    throw new AccessError(400, "Parámetros de paginación inválidos.");
  }
  return { limit, offset };
}

// The doctor ID comes exclusively from requireDoctor, never from request input.
// PostgreSQL executes this gateway as a read-only role subject to ownership RLS.
export async function readDoctorRecords(
  doctorId: string,
  resource: "orientaciones" | "cuestionarios" | "confort" | "pacientes",
  code: string | null = null,
  page?: ClinicalPageOptions,
) {
  const db = getServerDatabase();
  if (page) {
    const { data, error } = await db.rpc("read_doctor_clinical_page", {
      p_doctor: doctorId,
      p_resource: resource,
      p_code: code,
      p_limit: page.limit ?? 200,
      p_offset: page.offset ?? 0,
    });
    if (error || !Array.isArray(data))
      throw new AccessError(503, "No se pudieron cargar los registros clínicos.");
    return data as Record<string, unknown>[];
  }
  const records: Record<string, unknown>[] = [];
  for (let offset = 0; offset < 20000; offset += 200) {
    const { data, error } = await db.rpc("read_doctor_clinical_page", {
      p_doctor: doctorId, p_resource: resource, p_code: code,
      p_limit: 200, p_offset: offset,
    });
    if (error || !Array.isArray(data))
      throw new AccessError(503, "No se pudieron cargar todos tus registros clínicos.");
    records.push(...data);
    if (data.length < 200) return records;
  }
  // Never silently show a truncated history as a complete clinical record.
  throw new AccessError(503, "El historial supera el límite de consulta. Solicita una consulta filtrada.");
}
