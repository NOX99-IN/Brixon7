import { NextRequest, NextResponse } from "next/server";
import { and, asc, desc, eq, ilike, or } from "drizzle-orm";
import { db, products, productCategories, productFiles } from "@/db";
import { ensureSeeded } from "@/db/seed";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";
  const category = searchParams.get("category")?.trim() || "";
  const featured = searchParams.get("featured") === "true";

  const categories = await db
    .select()
    .from(productCategories)
    .orderBy(asc(productCategories.sortOrder), asc(productCategories.name));

  const conditions = [eq(products.isPublished, true)];
  if (featured) conditions.push(eq(products.isFeatured, true));
  if (category && category !== "all") {
    const foundCat = categories.find((c) => c.slug === category || c.id === category);
    if (foundCat) conditions.push(eq(products.categoryId, foundCat.id));
  }
  if (q) {
    conditions.push(
      or(
        ilike(products.title, `%${q}%`),
        ilike(products.shortDescription, `%${q}%`),
        ilike(products.description, `%${q}%`)
      )!
    );
  }

  const rows = await db
    .select({
      product: products,
      category: productCategories,
    })
    .from(products)
    .leftJoin(productCategories, eq(products.categoryId, productCategories.id))
    .where(and(...conditions))
    .orderBy(desc(products.isFeatured), desc(products.createdAt));

  // Only expose file metadata (count/size/version), NEVER file paths to public!
  const files = await db
    .select({
      id: productFiles.id,
      productId: productFiles.productId,
      fileName: productFiles.fileName,
      fileSizeBytes: productFiles.fileSizeBytes,
      version: productFiles.version,
    })
    .from(productFiles);

  const fileMetaMap = new Map<string, { fileCount: number; latestVersion: string; totalBytes: number }>();
  for (const f of files) {
    const cur = fileMetaMap.get(f.productId) ?? {
      fileCount: 0,
      latestVersion: f.version,
      totalBytes: 0,
    };
    cur.fileCount += 1;
    cur.totalBytes += f.fileSizeBytes;
    cur.latestVersion = f.version;
    fileMetaMap.set(f.productId, cur);
  }

  return NextResponse.json({
    categories,
    products: rows.map((r) => ({
      ...r.product,
      category: r.category,
      downloadMeta: fileMetaMap.get(r.product.id) ?? {
        fileCount: 0,
        latestVersion: "1.0.0",
        totalBytes: 0,
      },
    })),
  });
}
