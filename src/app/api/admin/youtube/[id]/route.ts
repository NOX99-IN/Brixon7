import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, youtubeVideos } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { extractYouTubeVideoId, sanitizeText } from "@/lib/utils";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("youtube");
    const { id } = await context.params;
    const body = await req.json();

    const updateFields: Record<string, unknown> = { updatedAt: new Date() };
    if (body.title !== undefined) updateFields.title = sanitizeText(body.title, 200);
    if (body.youtubeUrl !== undefined) {
      const vidId = extractYouTubeVideoId(body.youtubeUrl);
      if (vidId) {
        updateFields.videoId = vidId;
        updateFields.youtubeUrl = `https://www.youtube.com/watch?v=${vidId}`;
      }
    }
    if (body.thumbnailUrl !== undefined) updateFields.thumbnailUrl = String(body.thumbnailUrl).trim();
    if (body.description !== undefined)
      updateFields.description = sanitizeText(body.description, 3000);
    if (body.category !== undefined) updateFields.category = sanitizeText(body.category, 80);
    if (body.duration !== undefined) updateFields.duration = sanitizeText(body.duration, 20);
    if (body.isFeatured !== undefined) updateFields.isFeatured = Boolean(body.isFeatured);
    if (body.isPublished !== undefined) updateFields.isPublished = Boolean(body.isPublished);

    const [updated] = await db
      .update(youtubeVideos)
      .set(updateFields)
      .where(eq(youtubeVideos.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }
    return NextResponse.json({ video: updated });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("youtube");
    const { id } = await context.params;
    await db.delete(youtubeVideos).where(eq(youtubeVideos.id, id));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}
