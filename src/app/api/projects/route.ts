import { NextRequest, NextResponse } from "next/server";
import { and, asc, desc, eq, ilike, or } from "drizzle-orm";
import { db, projects, projectCategories, projectImages } from "@/db";
import { ensureSeeded } from "@/db/seed";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";
  const category = searchParams.get("category")?.trim() || "";
  const status = searchParams.get("status")?.trim() || "";
  const featured = searchParams.get("featured") === "true";

  const categories = await db
    .select()
    .from(projectCategories)
    .orderBy(asc(projectCategories.sortOrder), asc(projectCategories.name));

  const conditions = [eq(projects.isPublished, true)];
  if (featured) conditions.push(eq(projects.isFeatured, true));
  if (status && ["live", "beta", "coming_soon"].includes(status)) {
    conditions.push(eq(projects.status, status));
  }
  if (category && category !== "all") {
    const foundCat = categories.find((c) => c.slug === category || c.id === category);
    if (foundCat) conditions.push(eq(projects.categoryId, foundCat.id));
  }
  if (q) {
    conditions.push(
      or(
        ilike(projects.title, `%${q}%`),
        ilike(projects.shortDescription, `%${q}%`),
        ilike(projects.detailedDescription, `%${q}%`)
      )!
    );
  }

  const rows = await db
    .select({
      project: projects,
      category: projectCategories,
    })
    .from(projects)
    .leftJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
    .where(and(...conditions))
    .orderBy(desc(projects.isFeatured), asc(projects.sortOrder), desc(projects.createdAt));

  const images = await db
    .select()
    .from(projectImages)
    .orderBy(asc(projectImages.sortOrder));

  const imgMap = new Map<string, typeof images>();
  for (const img of images) {
    const list = imgMap.get(img.projectId) ?? [];
    list.push(img);
    imgMap.set(img.projectId, list);
  }

  return NextResponse.json({
    categories,
    projects: rows.map((r) => ({
      ...r.project,
      category: r.category,
      images: imgMap.get(r.project.id) ?? [],
    })),
  });
}
