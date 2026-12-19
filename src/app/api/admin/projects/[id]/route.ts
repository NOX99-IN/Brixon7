import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, projects, projectImages } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { sanitizeText, slugify } from "@/lib/utils";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("projects");
    const { id } = await context.params;
    const body = await req.json();

    const updateFields: Record<string, unknown> = { updatedAt: new Date() };
    if (body.title !== undefined) updateFields.title = sanitizeText(body.title, 160);
    if (body.slug !== undefined && body.slug) updateFields.slug = slugify(body.slug);
    if (body.thumbnailUrl !== undefined) updateFields.thumbnailUrl = String(body.thumbnailUrl).trim();
    if (body.shortDescription !== undefined)
      updateFields.shortDescription = sanitizeText(body.shortDescription, 500);
    if (body.detailedDescription !== undefined)
      updateFields.detailedDescription = sanitizeText(body.detailedDescription, 8000);
    if (body.categoryId !== undefined) updateFields.categoryId = body.categoryId || null;
    if (Array.isArray(body.techStack))
      updateFields.techStack = body.techStack.map((t: string) => sanitizeText(t, 50)).filter(Boolean);
    if (body.liveDemoUrl !== undefined) updateFields.liveDemoUrl = body.liveDemoUrl?.trim() || null;
    if (body.githubUrl !== undefined) updateFields.githubUrl = body.githubUrl?.trim() || null;
    if (body.status !== undefined) updateFields.status = body.status;
    if (body.isFeatured !== undefined) updateFields.isFeatured = Boolean(body.isFeatured);
    if (body.isPublished !== undefined) updateFields.isPublished = Boolean(body.isPublished);

    const [updated] = await db
      .update(projects)
      .set(updateFields)
      .where(eq(projects.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (Array.isArray(body.screenshots)) {
      await db.delete(projectImages).where(eq(projectImages.projectId, id));
      for (let i = 0; i < body.screenshots.length; i++) {
        const sc = body.screenshots[i];
        if (sc?.imageUrl?.trim()) {
          await db.insert(projectImages).values({
            projectId: id,
            imageUrl: sc.imageUrl.trim(),
            caption: sc.caption ? sanitizeText(sc.caption, 200) : null,
            sortOrder: i + 1,
          });
        }
      }
    }

    return NextResponse.json({ project: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("Update project error:", err);
    return NextResponse.json({ error: "Failed to update project" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("projects");
    const { id } = await context.params;
    await db.delete(projects).where(eq(projects.id, id));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}
