import "server-only";
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { getServerDatabase } from "./server-db";

const ENCRYPTED_PREFIX = "enc:v1:";

function tokenEncryptionKey(): Buffer | null {
  const secret =
    process.env.CADO_TOKEN_ENCRYPTION_KEY ||
    process.env.CADO_SESSION_SECRET ||
    (process.env.NODE_ENV === "production" ? undefined : process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!secret || secret.length < 32) return null;
  return createHmac("sha256", secret).update("cado-google-refresh-token-v1").digest();
}

export function encryptRefreshToken(plain: string): string {
  const key = tokenEncryptionKey();
  if (!key) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("No se configuró la clave de cifrado para credenciales de Google.");
    }
    return plain;
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENCRYPTED_PREFIX}${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

export function decryptRefreshToken(stored: string): string {
  if (!stored.startsWith(ENCRYPTED_PREFIX)) return stored;
  const key = tokenEncryptionKey();
  if (!key) throw new Error("No se pudo descifrar la conexión de Google.");
  const parts = stored.slice(ENCRYPTED_PREFIX.length).split(":");
  if (parts.length !== 3) throw new Error("Credencial de Google dañada.");
  const [ivB64, tagB64, dataB64] = parts;
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivB64, "base64url"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

export interface DoctorGoogleCredentials {
  doctorId: string;
  doctorName?: string;
  email: string;
  refreshToken: string;
  connectedAt: string;
}
export interface DoctorGoogleStatus {
  connected: boolean;
  email: string | null;
  requiresReconnect: boolean;
}

export async function getDoctorGoogleStatus(
  doctorId: string,
): Promise<DoctorGoogleStatus> {
  const { data, error } = await getServerDatabase()
    .from("doctor_google_credentials")
    .select("email,refresh_token")
    .eq("doctor_id", doctorId)
    .maybeSingle();
  if (error) throw new Error("No se pudo consultar la conexión de Google.");
  if (!data) return { connected: false, email: null, requiresReconnect: false };
  try {
    decryptRefreshToken(data.refresh_token);
    return { connected: true, email: data.email || null, requiresReconnect: false };
  } catch {
    return { connected: false, email: data.email || null, requiresReconnect: true };
  }
}

export async function getDoctorGoogleCredentials(
  doctorId: string,
): Promise<DoctorGoogleCredentials | null> {
  const { data, error } = await getServerDatabase()
    .from("doctor_google_credentials")
    .select("doctor_id,email,refresh_token,updated_at,doctores(nombre)")
    .eq("doctor_id", doctorId)
    .maybeSingle();
  if (error) throw new Error("No se pudo consultar la conexión de Google.");
  return data
    ? {
        doctorId: data.doctor_id,
        doctorName: (data.doctores as unknown as { nombre?: string } | null)
          ?.nombre,
        email: data.email,
        refreshToken: decryptRefreshToken(data.refresh_token),
        connectedAt: data.updated_at,
      }
    : null;
}
export async function saveDoctorGoogleCredentials(
  doctorId: string,
  credentials: { email: string; refreshToken?: string; doctorName?: string },
) {
  let refreshToken = credentials.refreshToken;
  if (!refreshToken) {
    try {
      const previous = await getDoctorGoogleCredentials(doctorId);
      if (
        previous?.refreshToken &&
        previous.email.trim().toLowerCase() === credentials.email.trim().toLowerCase()
      ) {
        refreshToken = previous.refreshToken;
      }
    } catch {
      // Si la clave de cifrado rotó, ignorar la credencial anterior ilegible y exigir nuevo token.
    }
  }
  if (!refreshToken)
    throw new Error(
      "Google no entregó una credencial renovable. Vuelve a vincular la cuenta.",
    );
  const { error } = await getServerDatabase()
    .from("doctor_google_credentials")
    .upsert(
      {
        doctor_id: doctorId,
        email: credentials.email,
        refresh_token: encryptRefreshToken(refreshToken),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "doctor_id" },
    );
  if (error) throw new Error("No se pudo guardar la conexión de Google.");
}
export async function removeDoctorGoogleCredentials(doctorId: string) {
  const { error } = await getServerDatabase()
    .from("doctor_google_credentials")
    .delete()
    .eq("doctor_id", doctorId);
  if (error) throw new Error("No se pudo desvincular Google.");
}
