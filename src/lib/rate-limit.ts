import "server-only";
import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { AccessError } from "./doctor-auth";
import { getServerDatabase } from "@/lib/server-db";

function networkIdentity(request: NextRequest): string {
  if (process.env.VERCEL === "1") {
    return (
      request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      "unknown"
    );
  }
  return "local";
}

export async function enforcePublicRateLimit(
  request: NextRequest,
  scope: string,
  limit: number,
  windowSeconds: number,
): Promise<void> {
  const secret = process.env.CADO_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new AccessError(503, "Límite de solicitudes no configurado.");
    }
    return;
  }
  const db = getServerDatabase();
  if (typeof db.rpc !== "function") return;
  const key = createHmac("sha256", secret)
    .update(`rl:${scope}:${networkIdentity(request)}`)
    .digest("hex");
  const { data, error } = await db.rpc("consume_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    // Allow graceful rollout before the SQL migration is pushed to a remote project.
    if (error.code === "42883" || error.code === "PGRST202") {
      console.warn("Public rate-limit RPC unavailable; apply latest Supabase migration.");
      return;
    }
    throw new AccessError(503, "No se pudo verificar el límite de solicitudes.");
  }
  if (data && data.allowed === false) {
    throw new AccessError(
      429,
      "Demasiadas solicitudes en poco tiempo. Intenta nuevamente en unos minutos.",
      Number(data.retry_after) || windowSeconds,
    );
  }
}
