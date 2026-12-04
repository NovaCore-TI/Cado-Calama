export const BLOG_IMAGE_BUCKET = "cado-blog-images";
// Límite de entrada de 4 MB (bajo el tope de 4.5 MB de Vercel Functions);
// el servidor comprime automáticamente cualquier formato soportado a WebP ligero.
export const MAX_BLOG_IMAGE_BYTES = 4 * 1024 * 1024;
export const BLOG_IMAGE_MAX_DIMENSION = 1280;
export const BLOG_IMAGE_WEBP_QUALITY = 80;
export const BLOG_IMAGE_ROUTE_PREFIX = "/api/blog/imagen/";
export const ACCEPTED_IMAGE_MIME =
  "image/png,image/jpeg,image/webp,image/avif,image/gif,image/tiff";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BLOG_IMAGE_URL_RE =
  /^\/api\/blog\/imagen\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/i;
const STATIC_BRAND_URL_RE = /^\/brand\/[a-z0-9][a-z0-9._-]{0,120}\.(?:webp|png|jpe?g)$/i;

export function isBlogImageUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

export function isBlogImageFile(value: unknown): value is string {
  if (typeof value !== "string" || !value.endsWith(".webp")) return false;
  return UUID_RE.test(value.slice(0, -5));
}

export function safeBlogImageUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 300) return undefined;
  if (BLOG_IMAGE_URL_RE.test(trimmed) || STATIC_BRAND_URL_RE.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

export function detectBlogImageType(bytes: Uint8Array): { mime: string; extension: string } | null {
  if (bytes.length < 12) return null;
  const buf = Buffer.from(bytes);
  // PNG
  if (bytes.length >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { mime: "image/png", extension: "png" };
  }
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: "image/jpeg", extension: "jpg" };
  }
  // WebP
  if (
    bytes.length >= 16 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return { mime: "image/webp", extension: "webp" };
  }
  // GIF (GIF87a / GIF89a)
  if (bytes.length >= 14 && (buf.toString("ascii", 0, 6) === "GIF87a" || buf.toString("ascii", 0, 6) === "GIF89a")) {
    return { mime: "image/gif", extension: "gif" };
  }
  // AVIF (ISO BMFF ftyp box con marca avif / avis)
  if (bytes.length >= 16 && buf.toString("ascii", 4, 8) === "ftyp") {
    const brandWindow = buf.toString("ascii", 8, Math.min(bytes.length, 32));
    if (brandWindow.includes("avif") || brandWindow.includes("avis")) {
      return { mime: "image/avif", extension: "avif" };
    }
  }
  // TIFF (II*0 / MM0*)
  if (
    (bytes[0] === 0x49 && bytes[1] === 0x49 && bytes[2] === 0x2a && bytes[3] === 0x00) ||
    (bytes[0] === 0x4d && bytes[1] === 0x4d && bytes[2] === 0x00 && bytes[3] === 0x2a)
  ) {
    return { mime: "image/tiff", extension: "tiff" };
  }
  return null;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
