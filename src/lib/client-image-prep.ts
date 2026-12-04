// Pre-comprime en el navegador imágenes grandes (entre 3.5 MB y 5 MB) a WebP antes de enviarlas,
// permitiendo cumplir el requisito de hasta 5 MB sin superar el límite de payload de 4.5 MB de Vercel.
const CLIENT_COMPRESS_THRESHOLD = 3.5 * 1024 * 1024;

export async function prepareImageForUpload(file: File, maxDimension = 1920): Promise<File> {
  if (typeof window === 'undefined' || file.size <= CLIENT_COMPRESS_THRESHOLD) {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    try {
      const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(bitmap, 0, 0, width, height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/webp', 0.88),
      );
      if (!blob || blob.size === 0 || blob.size >= file.size) return file;
      const baseName = file.name.replace(/\.[^/.]+$/, '') || 'imagen';
      return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
    } finally {
      bitmap.close();
    }
  } catch {
    return file;
  }
}
