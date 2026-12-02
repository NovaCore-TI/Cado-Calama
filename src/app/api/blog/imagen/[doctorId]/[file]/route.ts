import { NextRequest, NextResponse } from "next/server";
import { getServerDatabase } from "@/lib/server-db";
import { BLOG_IMAGE_BUCKET, isBlogImageFile, isBlogImageUuid } from "@/lib/blog-images";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ doctorId: string; file: string }> },
) {
  const { doctorId, file } = await params;
  if (!isBlogImageUuid(doctorId) || !isBlogImageFile(file)) {
    return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const { data, error } = await getServerDatabase()
      .storage
      .from(BLOG_IMAGE_BUCKET)
      .download(`${doctorId}/${file}`);
    if (error || !data) {
      return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
    }
    return new NextResponse(Buffer.from(await data.arrayBuffer()), {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
