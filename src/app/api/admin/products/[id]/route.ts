import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, products, productFiles } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { sanitizeText, slugify } from "@/lib/utils";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("products");
    const { id } = await context.params;
    const body = await req.json();

    const updateFields: Record<string, unknown> = { updatedAt: new Date() };
    if (body.title !== undefined) updateFields.title = sanitizeText(body.title, 160);
    if (body.slug !== undefined && body.slug) updateFields.slug = slugify(body.slug);
    if (body.thumbnailUrl !== undefined) updateFields.thumbnailUrl = String(body.thumbnailUrl).trim();
    if (Array.isArray(body.galleryImages)) updateFields.galleryImages = body.galleryImages.filter(Boolean);
    if (body.shortDescription !== undefined)
      updateFields.shortDescription = sanitizeText(body.shortDescription, 500);
    if (body.description !== undefined)
      updateFields.description = sanitizeText(body.description, 8000);
    if (Array.isArray(body.features))
      updateFields.features = body.features.map((f: string) => sanitizeText(f, 200)).filter(Boolean);
    if (body.priceInr !== undefined) updateFields.priceInr = Math.max(0, Number(body.priceInr));
    if (body.discountPriceInr !== undefined) {
      updateFields.discountPriceInr =
        body.discountPriceInr === null || body.discountPriceInr === ""
          ? null
          : Math.max(0, Number(body.discountPriceInr));
    }
    if (body.categoryId !== undefined) updateFields.categoryId = body.categoryId || null;
    if (body.previewUrl !== undefined) updateFields.previewUrl = body.previewUrl?.trim() || null;
    if (body.inventory !== undefined) {
      updateFields.inventory =
        body.inventory === null || body.inventory === "" ? null : Math.max(0, Number(body.inventory));
    }
    if (body.isFeatured !== undefined) updateFields.isFeatured = Boolean(body.isFeatured);
    if (body.isPublished !== undefined) updateFields.isPublished = Boolean(body.isPublished);

    const [updated] = await db
      .update(products)
      .set(updateFields)
      .where(eq(products.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    if (body.file?.filePath && body.file?.fileName) {
      await db.insert(productFiles).values({
        productId: id,
        fileName: body.file.fileName,
        filePath: body.file.filePath,
        fileSizeBytes: Number(body.file.fileSizeBytes || 0),
        mimeType: body.file.mimeType || "application/octet-stream",
        version: body.file.version || "1.0.0",
      });
    }

    return NextResponse.json({ product: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("Update product error:", err);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("products");
    const { id } = await context.params;
    await db.delete(products).where(eq(products.id, id));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}
