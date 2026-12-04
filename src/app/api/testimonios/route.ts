import { randomUUID } from 'node:crypto';
import { NextRequest } from 'next/server';
import sharp from 'sharp';
import { AccessError, accessFailure, privateJson, requireDoctor } from '@/lib/doctor-auth';
import { readJsonBody } from '@/lib/request-body';
import { getServerDatabase } from '@/lib/server-db';
import { CLINIC } from '@/lib/clinic';
import {
  googleReviewUrl,
  isUuid,
  MAX_TESTIMONIAL_BYTES,
  TESTIMONIAL_BUCKET,
  TESTIMONIAL_FIELDS,
  TESTIMONIAL_IMAGE_WIDTHS,
  testimonialImageType,
  testimonialVariantPath,
  testimonialVariantPaths,
} from '@/lib/testimonials';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const admin = request.nextUrl.searchParams.get('admin') === '1';
    const doctor = admin ? (await requireDoctor(request)).doctor : null;
    let query = getServerDatabase().from('testimonios').select(TESTIMONIAL_FIELDS).order('created_at', { ascending: false }).limit(60);
    query = doctor ? query.eq('doctor_id', doctor.id) : query.eq('publicado', true);
    const { data, error } = await query;
    if (error) throw new AccessError(503, 'No se pudieron cargar los testimonios. Revisa la conexión del servicio.');
    return privateJson({ ok: true, data: data || [] });
  } catch (error) { return accessFailure(error); }
}

export async function POST(request: NextRequest) {
  try {
    const { doctor } = await requireDoctor(request);
    if (Number(request.headers.get('content-length')) > MAX_TESTIMONIAL_BYTES + 65_536) {
      throw new AccessError(413, 'La imagen debe pesar como máximo 5 MB.');
    }
    const form = await request.formData();
    const file = form.get('imagen');
    const titulo = String(form.get('titulo') || '').trim();
    const texto = String(form.get('texto_alternativo') || '').trim();
    const sourceUrl = googleReviewUrl(String(form.get('source_url') || CLINIC.mapsUrl));
    const publicarAhora = String(form.get('publicar_ahora') || '').trim() === 'true';
    if (
      !(file instanceof File) ||
      !file.size ||
      file.size > MAX_TESTIMONIAL_BYTES ||
      titulo.length < 2 ||
      titulo.length > 120 ||
      texto.length < 10 ||
      texto.length > 2000 ||
      !sourceUrl
    ) {
      throw new AccessError(
        400,
        'Completa el título, la transcripción y un enlace de Google válido. Usa una imagen PNG, JPG, WebP, AVIF, GIF o TIFF de hasta 5 MB.',
      );
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = testimonialImageType(bytes);
    if (!type) {
      throw new AccessError(400, 'El archivo debe ser una imagen válida (PNG, JPG, WebP, AVIF, GIF o TIFF).');
    }

    // Elimina metadatos EXIF y convierte automáticamente la captura principal + 4 variantes responsivas a WebP.
    const rawBuffer = Buffer.from(bytes);
    let optimizedWebp: Buffer;
    let variants: { path: string; body: Buffer }[];
    const id = randomUUID();
    const path = `${doctor.id}/${id}.webp`;
    try {
      const pipeline = sharp(rawBuffer, { limitInputPixels: 24_000_000 }).autoOrient();
      optimizedWebp = await pipeline
        .clone()
        .resize({ width: 1600, height: 4096, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 86, effort: 4 })
        .toBuffer();
      variants = await Promise.all(
        TESTIMONIAL_IMAGE_WIDTHS.map(async width => ({
          path: testimonialVariantPath(path, width),
          body: await pipeline
            .clone()
            .resize({ width, height: 4096, fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 84, effort: 4 })
            .toBuffer(),
        })),
      );
    } catch {
      throw new AccessError(400, 'El archivo no es una imagen válida o supera el tamaño permitido.');
    }

    const db = getServerDatabase();
    const uploadedPaths: string[] = [];
    const { error: uploadError } = await db.storage
      .from(TESTIMONIAL_BUCKET)
      .upload(path, optimizedWebp, { contentType: 'image/webp', upsert: false });
    if (uploadError) throw new AccessError(503, 'No se pudo subir la imagen. Revisa la conexión del servicio.');
    uploadedPaths.push(path);

    const variantUploads = await Promise.all(
      variants.map(async variant => {
        const res = await db.storage
          .from(TESTIMONIAL_BUCKET)
          .upload(variant.path, variant.body, { contentType: 'image/webp', upsert: false });
        if (!res.error) uploadedPaths.push(variant.path);
        return res;
      }),
    );
    if (variantUploads.some(res => res.error)) {
      await db.storage.from(TESTIMONIAL_BUCKET).remove(uploadedPaths).catch(() => {});
      throw new AccessError(503, 'No se pudo preparar la imagen. Revisa la conexión del servicio.');
    }

    const { data, error } = await db
      .from('testimonios')
      .insert({
        id,
        doctor_id: doctor.id,
        titulo,
        texto_alternativo: texto,
        source_url: sourceUrl,
        object_path: path,
        content_type: 'image/webp',
        publicado: publicarAhora,
      })
      .select(TESTIMONIAL_FIELDS)
      .single();
    if (error) {
      await db.storage.from(TESTIMONIAL_BUCKET).remove(uploadedPaths).catch(() => {});
      throw new AccessError(503, 'No se pudo guardar el testimonio.');
    }
    const originalBytes = rawBuffer.length;
    const compressedBytes = optimizedWebp.length;
    const savedPercent = originalBytes > 0 ? Math.max(0, Math.round((1 - compressedBytes / originalBytes) * 100)) : 0;
    return privateJson({ ok: true, data, originalBytes, compressedBytes, savedPercent }, 201);
  } catch (error) { return accessFailure(error); }
}

export async function PATCH(request: NextRequest) {
  try {
    const { doctor } = await requireDoctor(request);
    const body = await readJsonBody<{
      id?: unknown;
      publicado?: unknown;
      titulo?: unknown;
      texto_alternativo?: unknown;
      source_url?: unknown;
    }>(request);
    if (!isUuid(body.id)) throw new AccessError(400, 'Acción inválida.');

    const update: Record<string, unknown> = {};
    if (body.publicado !== undefined) {
      if (typeof body.publicado !== 'boolean') throw new AccessError(400, 'Estado de publicación inválido.');
      update.publicado = body.publicado;
    }
    if (body.titulo !== undefined) {
      const titulo = typeof body.titulo === 'string' ? body.titulo.trim() : '';
      if (titulo.length < 2 || titulo.length > 120) {
        throw new AccessError(400, 'El título debe tener entre 2 y 120 caracteres.');
      }
      update.titulo = titulo;
    }
    if (body.texto_alternativo !== undefined) {
      const texto = typeof body.texto_alternativo === 'string' ? body.texto_alternativo.trim() : '';
      if (texto.length < 10 || texto.length > 2000) {
        throw new AccessError(400, 'La transcripción debe tener entre 10 y 2000 caracteres.');
      }
      update.texto_alternativo = texto;
    }
    if (body.source_url !== undefined) {
      const sourceUrl = googleReviewUrl(typeof body.source_url === 'string' ? body.source_url.trim() : '');
      if (!sourceUrl) throw new AccessError(400, 'Ingresa un enlace de Google válido.');
      update.source_url = sourceUrl;
    }
    if (Object.keys(update).length === 0) throw new AccessError(400, 'Acción inválida.');

    const { data, error } = await getServerDatabase()
      .from('testimonios')
      .update(update)
      .eq('id', body.id)
      .eq('doctor_id', doctor.id)
      .select(TESTIMONIAL_FIELDS)
      .maybeSingle();
    if (error) throw new AccessError(503, 'No se pudo actualizar el testimonio.');
    if (!data) throw new AccessError(404, 'Testimonio no disponible.');
    return privateJson({ ok: true, data });
  } catch (error) { return accessFailure(error); }
}

export async function DELETE(request: NextRequest) {
  try {
    const { doctor } = await requireDoctor(request);
    const { id } = await readJsonBody<{ id?: unknown }>(request);
    if (!isUuid(id)) throw new AccessError(400, 'Referencia inválida.');
    const db = getServerDatabase();
    const { data, error } = await db.from('testimonios').delete().eq('id', id).eq('doctor_id', doctor.id).select('object_path').maybeSingle();
    if (error) throw new AccessError(503, 'No se pudo eliminar el testimonio.');
    if (!data) throw new AccessError(404, 'Testimonio no disponible.');
    const { error: cleanupError } = await db.storage.from(TESTIMONIAL_BUCKET).remove([data.object_path, ...testimonialVariantPaths(data.object_path)]);
    if (cleanupError) console.warn('Testimonial removed; private image cleanup pending.');
    return privateJson({ ok: true });
  } catch (error) { return accessFailure(error); }
}
