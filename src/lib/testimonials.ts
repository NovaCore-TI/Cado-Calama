export const TESTIMONIAL_BUCKET = 'cado-testimonios';
// Límite de entrada de 4 MB (bajo el tope de 4.5 MB de Vercel Functions);
// el servidor comprime automáticamente cualquier formato soportado a WebP ligero.
export const MAX_TESTIMONIAL_BYTES = 4 * 1024 * 1024;
export const TESTIMONIAL_IMAGE_WIDTHS = [384, 640, 960, 1280] as const;
export const TESTIMONIAL_FIELDS = 'id,titulo,texto_alternativo,source_url,publicado,created_at';
export function testimonialVariantPath(objectPath: string, width: number): string {
  return `${objectPath.replace(/\.[^/.]+$/, '')}_w${width}.webp`;
}
export function testimonialVariantPaths(objectPath: string): string[] {
  return TESTIMONIAL_IMAGE_WIDTHS.map(width => testimonialVariantPath(objectPath, width));
}
export interface Testimonial {
  id: string;
  titulo: string;
  texto_alternativo: string;
  source_url: string;
  publicado: boolean;
  created_at: string;
}
export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);
}
export function googleReviewUrl(value: string): string | null {
  if (value.length > 2048) return null;
  try {
    const url = new URL(value);
    const validHost = url.hostname === 'google.com' || url.hostname.endsWith('.google.com') || url.hostname === 'share.google' || url.hostname === 'maps.app.goo.gl';
    return url.protocol === 'https:' && validHost && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
export function testimonialImageType(bytes: Uint8Array): { mime: string; extension: string } | null {
  const buffer = Buffer.from(bytes);
  // PNG
  if (buffer.length >= 24 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return { mime: 'image/png', extension: 'png' };
  }
  // JPEG
  if (buffer.length >= 12 && buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255) {
    return { mime: 'image/jpeg', extension: 'jpg' };
  }
  // WebP
  if (buffer.length >= 16 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return { mime: 'image/webp', extension: 'webp' };
  }
  // GIF (GIF87a / GIF89a)
  if (buffer.length >= 14 && (buffer.toString('ascii', 0, 6) === 'GIF87a' || buffer.toString('ascii', 0, 6) === 'GIF89a')) {
    return { mime: 'image/gif', extension: 'gif' };
  }
  // AVIF (ISO BMFF ftyp box con marca avif / avis)
  if (buffer.length >= 16 && buffer.toString('ascii', 4, 8) === 'ftyp') {
    const brandWindow = buffer.toString('ascii', 8, Math.min(buffer.length, 32));
    if (brandWindow.includes('avif') || brandWindow.includes('avis')) {
      return { mime: 'image/avif', extension: 'avif' };
    }
  }
  // TIFF (little-endian II*0 / big-endian MM0*)
  if (
    buffer.length >= 12 &&
    ((buffer[0] === 0x49 && buffer[1] === 0x49 && buffer[2] === 0x2a && buffer[3] === 0x00) ||
      (buffer[0] === 0x4d && buffer[1] === 0x4d && buffer[2] === 0x00 && buffer[3] === 0x2a))
  ) {
    return { mime: 'image/tiff', extension: 'tiff' };
  }
  return null;
}
