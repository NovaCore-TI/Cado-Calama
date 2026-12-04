import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cachedClient: { cacheKey: string; client: SupabaseClient } | null = null;

// Never export this client from a module imported by browser components.
export function getServerDatabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    throw new Error("El servicio de datos no está configurado.");
  const cacheKey = `${url}::${key}`;
  if (cachedClient && cachedClient.cacheKey === cacheKey) {
    return cachedClient.client;
  }
  const client = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  cachedClient = { cacheKey, client };
  return client;
}
