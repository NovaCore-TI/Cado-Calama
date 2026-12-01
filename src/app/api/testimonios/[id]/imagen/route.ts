import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { AccessError, accessFailure, requireDoctor } from '@/lib/doctor-auth';
import { getServerDatabase } from '@/lib/server-db';
import {
  isUuid,
  MAX_TESTIMONIAL_BYTES,
  TESTIMONIAL_BUCKET,
  TESTIMONIAL_IMAGE_WIDTHS,
  testimonialVariantPath,
} from '@/lib/testimonials';
import { enforcePublicRateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    if (!isUuid(id)) throw new AccessError(404, 'Imagen no disponible.');
    const admin = request.nextUrl.searchParams.get('admin') === '1';
    const requestedWidth = request.nextUrl.searchParams.get('w');
    const width = requestedWidth === null ? 960 : TESTIMONIAL_IMAGE_WIDTHS.find(value => String(value) === requestedWidth);
    if (!admin && width === undefined) throw new AccessError(400, 'Tamaño de imagen no disponible.');
    if (!admin) await enforcePublicRateLimit(request, 'testimonial_img', 120, 60);
    const doctor = admin ? (await requireDoctor(request)).doctor : null;
    const db = getServerDatabase();
    let query = db.from('testimonios').select('object_path,content_type').eq('id', id);
    query = doctor ? query.eq('doctor_id', doctor.id) : query.eq('publicado', true);
    const { data, error } = await query.maybeSingle();
    if (error) throw new AccessError(503, 'No se pudo cargar la imagen.');
    if (!data) throw new AccessError(404, 'Imagen no disponible.');

    // Serve pre-generated WebP variant directly when available (zero per-request sharp CPU).
    // Always checks publication above and uses no-store so withdrawal takes effect immediately.
    if (!admin && width) {
      const variantResult = await db.storage.from(TESTIMONIAL_BUCKET).download(testimonialVariantPath(data.object_path, width));
      if (!variantResult.error && variantResult.data && variantResult.data.size <= MAX_TESTIMONIAL_BYTES) {
        const variantBytes = new Uint8Array(await variantResult.data.arrayBuffer());
        // Guard against test mocks that return the original JPEG/PNG for any path.
        if (
          variantBytes.length >= 16 &&
          Buffer.from(variantBytes.subarray(0, 4)).toString('ascii') === 'RIFF' &&
          Buffer.from(variantBytes.subarray(8, 12)).toString('ascii') === 'WEBP'
        ) {
          return new NextResponse(variantBytes, {
            headers: {
              'Content-Type': 'image/webp',
              'X-Content-Type-Options': 'nosniff',
              'Cache-Control': 'no-store',
            },
          });
        }
      }
    }

    const result = await db.storage.from(TESTIMONIAL_BUCKET).download(data.object_path);
    if (result.error || !result.data || result.data.size > MAX_TESTIMONIAL_BYTES) {
      throw new AccessError(503, 'No se pudo cargar la imagen.');
    }
    const original = await result.data.arrayBuffer();
    const body = admin ? original : new Uint8Array(await sharp(Buffer.from(original), { limitInputPixels: 24_000_000 })
      .autoOrient()
      .resize({ width, height: 4096, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer());
    return new NextResponse(body, {
      headers: {
        'Content-Type': admin ? data.content_type : 'image/webp',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) { return accessFailure(error); }
}
