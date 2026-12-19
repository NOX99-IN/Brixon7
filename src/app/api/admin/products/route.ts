import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db, products, productCategories, productFiles, productDownloads } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { sanitizeText, slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin("products");
    const [allProducts, categories, files] = await Promise.all([
      db.select().from(products).orderBy(desc(products.createdAt)),
      db
        .select()
        .from(productCategories)
        .orderBy(asc(productCategories.sortOrder), asc(productCategories.name)),
      db.select().from(productFiles),
    ]);

    const fileMap = new Map<string, typeof files>();
    for (const f of files) {
      const arr = fileMap.get(f.productId) ?? [];
      arr.push(f);
      fileMap.set(f.productId, arr);
    }

    const downloadRows = await db
      .select({
        productId: productDownloads.productId,
        downloads: sql<number>`count(*)`,
      })
      .from(productDownloads)
      .groupBy(productDownloads.productId);
    const downloadMap = new Map(
      downloadRows.map((d) => [d.productId, Number(d.downloads ?? 0)])
    );

    return NextResponse.json({
      categories,
      products: allProducts.map((p) => ({
        ...p,
        files: fileMap.get(p.id) ?? [],
        downloads: downloadMap.get(p.id) ?? 0,
      })),
    });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

const createProductSchema = z.object({
  title: z.string().min(2).max(160),
  slug: z.string().max(120).optional(),
  thumbnailUrl: z.string().min(1).max(600),
  galleryImages: z.array(z.string()).default([]),
  shortDescription: z.string().min(5).max(500),
  description: z.string().min(10).max(8000),
  features: z.array(z.string()).default([]),
  priceInr: z.number().int().min(0).max(10_000_000),
  discountPriceInr: z.number().int().min(0).max(10_000_000).nullable().optional(),
  categoryId: z.string().uuid().nullable().optional(),
  previewUrl: z.string().max(500).nullable().optional(),
  inventory: z.number().int().min(0).nullable().optional(),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  file: z
    .object({
      fileName: z.string(),
      filePath: z.string(),
      fileSizeBytes: z.number().int().min(0),
      mimeType: z.string().default("application/octet-stream"),
      version: z.string().default("1.0.0"),
    })
    .nullable()
    .optional(),
});

export async function POST(req: NextRequest) {
  try {
    await requireAdmin("products");
    const body = await req.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid product data" },
        { status: 400 }
      );
    }

    const baseSlug = slugify(parsed.data.slug || parsed.data.title);
    const existing = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.slug, baseSlug))
      .limit(1);
    const finalSlug = existing.length
      ? `${baseSlug}-${Date.now().toString().slice(-4)}`
      : baseSlug;

    const [created] = await db
      .insert(products)
      .values({
        title: sanitizeText(parsed.data.title, 160),
        slug: finalSlug,
        thumbnailUrl: parsed.data.thumbnailUrl.trim(),
        galleryImages: parsed.data.galleryImages.filter(Boolean),
        shortDescription: sanitizeText(parsed.data.shortDescription, 500),
        description: sanitizeText(parsed.data.description, 8000),
        features: parsed.data.features.map((f) => sanitizeText(f, 200)).filter(Boolean),
        priceInr: parsed.data.priceInr,
        discountPriceInr: parsed.data.discountPriceInr ?? null,
        categoryId: parsed.data.categoryId ?? null,
        previewUrl: parsed.data.previewUrl?.trim() || null,
        inventory: parsed.data.inventory ?? null,
        isFeatured: parsed.data.isFeatured,
        isPublished: parsed.data.isPublished,
      })
      .returning();

    if (parsed.data.file) {
      await db.insert(productFiles).values({
        productId: created.id,
        ...parsed.data.file,
      });
    }

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("Create product error:", err);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
