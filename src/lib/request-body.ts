import "server-only";
import { NextRequest } from "next/server";
import { AccessError } from "./doctor-auth";

export function isSecureRequest(request: NextRequest): boolean {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwarded === "https") return true;
  if (forwarded === "http") return false;
  try {
    if (new URL(request.url).protocol === "https:") return true;
  } catch {}
  try {
    if (process.env.NEXT_PUBLIC_APP_URL) {
      return new URL(process.env.NEXT_PUBLIC_APP_URL).protocol === "https:";
    }
  } catch {}
  return false;
}

export async function readJsonBody<T = Record<string, unknown>>(
  request: NextRequest,
): Promise<T> {
  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    throw new AccessError(400, "La solicitud no tiene un formato JSON válido.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
    throw new AccessError(400, "La solicitud debe ser un objeto JSON válido.");
  return parsed as T;
}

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
