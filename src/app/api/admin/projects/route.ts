import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { asc, desc, eq } from "drizzle-orm";
import { db, projects, projectCategories, projectImages } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { sanitizeText, slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin("projects");
    const [allProjects, categories, images] = await Promise.all([
      db
        .select()
        .from(projects)
        .orderBy(asc(projects.sortOrder), desc(projects.createdAt)),
      db
        .select()
        .from(projectCategories)
        .orderBy(asc(projectCategories.sortOrder), asc(projectCategories.name)),
      db.select().from(projectImages).orderBy(asc(projectImages.sortOrder)),
    ]);

    const imgMap = new Map<string, typeof images>();
    for (const img of images) {
      const list = imgMap.get(img.projectId) ?? [];
      list.push(img);
      imgMap.set(img.projectId, list);
    }

    return NextResponse.json({
      categories,
      projects: allProjects.map((p) => ({
        ...p,
        images: imgMap.get(p.id) ?? [],
      })),
    });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

const projectSchema = z.object({
  title: z.string().min(2).max(160),
  slug: z.string().max(120).optional(),
  thumbnailUrl: z.string().min(1).max(600),
  shortDescription: z.string().min(5).max(500),
  detailedDescription: z.string().min(10).max(8000),
  categoryId: z.string().uuid().optional().nullable(),
  newCategoryName: z.string().max(80).optional(),
  techStack: z.array(z.string()).default([]),
  liveDemoUrl: z.string().max(500).optional().nullable(),
  githubUrl: z.string().max(500).optional().nullable(),
  status: z.enum(["live", "beta", "coming_soon"]).default("live"),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  screenshots: z
    .array(z.object({ imageUrl: z.string(), caption: z.string().optional() }))
    .default([]),
});

export async function POST(req: NextRequest) {
  try {
    await requireAdmin("projects");
    const body = await req.json();

    // Support quick category creation when action === 'create_category'
    if (body?.action === "create_category") {
      const name = sanitizeText(body.name, 80);
      if (!name) {
        return NextResponse.json({ error: "Category name required" }, { status: 400 });
      }
      const slug = slugify(name);
      const [cat] = await db
        .insert(projectCategories)
        .values({ name, slug, description: sanitizeText(body.description, 200) || null })
        .returning();
      return NextResponse.json({ category: cat }, { status: 201 });
    }

    const parsed = projectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid project data" },
        { status: 400 }
      );
    }

    let categoryId = parsed.data.categoryId || null;
    if (!categoryId && parsed.data.newCategoryName?.trim()) {
      const cName = sanitizeText(parsed.data.newCategoryName, 80);
      const [cat] = await db
        .insert(projectCategories)
        .values({ name: cName, slug: `${slugify(cName)}-${Date.now().toString().slice(-3)}` })
        .returning();
      categoryId = cat.id;
    }

    const baseSlug = slugify(parsed.data.slug || parsed.data.title);
    const existingSlug = await db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.slug, baseSlug))
      .limit(1);
    const finalSlug = existingSlug.length ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const [created] = await db
      .insert(projects)
      .values({
        title: sanitizeText(parsed.data.title, 160),
        slug: finalSlug,
        thumbnailUrl: parsed.data.thumbnailUrl.trim(),
        shortDescription: sanitizeText(parsed.data.shortDescription, 500),
        detailedDescription: sanitizeText(parsed.data.detailedDescription, 8000),
        categoryId,
        techStack: parsed.data.techStack.map((t) => sanitizeText(t, 50)).filter(Boolean),
        liveDemoUrl: parsed.data.liveDemoUrl?.trim() || null,
        githubUrl: parsed.data.githubUrl?.trim() || null,
        status: parsed.data.status,
        isFeatured: parsed.data.isFeatured,
        isPublished: parsed.data.isPublished,
      })
      .returning();

    if (parsed.data.screenshots.length > 0) {
      for (let i = 0; i < parsed.data.screenshots.length; i++) {
        const sc = parsed.data.screenshots[i];
        if (sc.imageUrl.trim()) {
          await db.insert(projectImages).values({
            projectId: created.id,
            imageUrl: sc.imageUrl.trim(),
            caption: sc.caption ? sanitizeText(sc.caption, 200) : null,
            sortOrder: i + 1,
          });
        }
      }
    }

    return NextResponse.json({ project: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("Admin create project error:", err);
    return NextResponse.json({ error: "Failed to create project" }, { status: 500 });
  }
}
