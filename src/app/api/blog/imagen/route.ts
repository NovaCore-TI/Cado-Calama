import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import sharp from "sharp";
import { AccessError, accessFailure, privateJson, requireDoctor } from "@/lib/doctor-auth";
import { getServerDatabase } from "@/lib/server-db";
import {
  BLOG_IMAGE_BUCKET,
  BLOG_IMAGE_MAX_DIMENSION,
  BLOG_IMAGE_ROUTE_PREFIX,
  BLOG_IMAGE_WEBP_QUALITY,
  detectBlogImageType,
  MAX_BLOG_IMAGE_BYTES,
} from "@/lib/blog-images";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const { doctor } = await requireDoctor(request);
    if (Number(request.headers.get("content-length")) > MAX_BLOG_IMAGE_BYTES + 65_536) {
      throw new AccessError(413, "La imagen debe pesar como máximo 4 MB.");
    }
    const form = await request.formData();
    const file = form.get("imagen");
    const alt = String(form.get("alt") || "").trim().slice(0, 240);
    if (!(file instanceof File) || !file.size || file.size > MAX_BLOG_IMAGE_BYTES) {
      throw new AccessError(400, "Selecciona una imagen PNG, JPG, WebP, AVIF, GIF o TIFF de hasta 4 MB.");
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = detectBlogImageType(bytes);
    if (!type) {
      throw new AccessError(400, "El archivo debe ser una imagen válida (PNG, JPG, WebP, AVIF, GIF o TIFF).");
    }

    const rawBuffer = Buffer.from(bytes);
    let compressed: Buffer;
    let width: number;
    let height: number;
    try {
      const output = await sharp(rawBuffer, { limitInputPixels: 24_000_000 })
        .autoOrient()
        .resize({
          width: BLOG_IMAGE_MAX_DIMENSION,
          height: BLOG_IMAGE_MAX_DIMENSION,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: BLOG_IMAGE_WEBP_QUALITY, effort: 4 })
        .toBuffer({ resolveWithObject: true });
      compressed = output.data;
      width = output.info.width;
      height = output.info.height;
    } catch {
      throw new AccessError(400, "No se pudo procesar la imagen. Verifica que el archivo no esté dañado.");
    }

    const id = randomUUID();
    const fileName = `${id}.webp`;
    const objectPath = `${doctor.id}/${fileName}`;
    const db = getServerDatabase();
    const { error: uploadError } = await db.storage
      .from(BLOG_IMAGE_BUCKET)
      .upload(objectPath, compressed, { contentType: "image/webp", upsert: false });
    if (uploadError) {
      throw new AccessError(503, "No se pudo guardar la imagen comprimida. Revisa la conexión del servicio.");
    }

    const savedPercent = rawBuffer.length > 0
      ? Math.max(0, Math.round((1 - compressed.length / rawBuffer.length) * 100))
      : 0;

    return privateJson(
      {
        ok: true,
        url: `${BLOG_IMAGE_ROUTE_PREFIX}${doctor.id}/${fileName}`,
        alt,
        width,
        height,
        originalBytes: rawBuffer.length,
        compressedBytes: compressed.length,
        savedPercent,
      },
      201,
    );
  } catch (error) {
    return accessFailure(error);
  }
}
