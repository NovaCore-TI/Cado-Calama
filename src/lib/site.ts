// OAuth and local development use NEXT_PUBLIC_APP_URL. Search metadata always
// points to the public site, even when the application runs on localhost.
// URL canónica: el dominio propio cadocalama.cl. Las direcciones *.vercel.app
// (producción y vistas previas) nunca son canónicas, para que Google indexe un solo dominio.
export function resolveSiteUrl(env: Record<string, string | undefined> = process.env) {
  const fallback = 'https://cadocalama.cl';
  try {
    const url = new URL(env.NEXT_PUBLIC_SITE_URL || fallback);
    const invalidHost = ['localhost', '127.0.0.1', '[::1]',
      'cadoodontologia.cl', 'www.cadoodontologia.cl'].includes(url.hostname);
    if (url.protocol !== 'https:' || url.username || url.password || invalidHost || url.hostname.endsWith('.localhost') || url.hostname.endsWith('.vercel.app')) return fallback;
    return url.origin;
  } catch { return fallback; }
}

export const SITE_URL = resolveSiteUrl();

export function serializeStructuredData(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
