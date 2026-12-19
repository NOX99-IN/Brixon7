import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, services } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { sanitizeText } from "@/lib/utils";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("services");
    const { id } = await context.params;
    const body = await req.json();

    const updateFields: Record<string, unknown> = { updatedAt: new Date() };
    if (body.title !== undefined) updateFields.title = sanitizeText(body.title, 160);
    if (body.shortDescription !== undefined)
      updateFields.shortDescription = sanitizeText(body.shortDescription, 400);
    if (body.description !== undefined)
      updateFields.description = sanitizeText(body.description, 5000);
    if (Array.isArray(body.features))
      updateFields.features = body.features.map((f: string) => sanitizeText(f, 200)).filter(Boolean);
    if (body.startingPriceInr !== undefined)
      updateFields.startingPriceInr = Math.max(0, Number(body.startingPriceInr));
    if (body.priceLabel !== undefined)
      updateFields.priceLabel = sanitizeText(body.priceLabel, 60);
    if (body.deliveryTimeline !== undefined)
      updateFields.deliveryTimeline = sanitizeText(body.deliveryTimeline, 80);
    if (body.coverImageUrl !== undefined)
      updateFields.coverImageUrl = body.coverImageUrl?.trim() || null;
    if (body.category !== undefined)
      updateFields.category = sanitizeText(body.category, 80) || "Development";
    if (body.icon !== undefined) updateFields.icon = String(body.icon);
    if (body.isFeatured !== undefined) updateFields.isFeatured = Boolean(body.isFeatured);
    if (body.isPublished !== undefined) updateFields.isPublished = Boolean(body.isPublished);

    const [updated] = await db
      .update(services)
      .set(updateFields)
      .where(eq(services.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }
    return NextResponse.json({ service: updated });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("services");
    const { id } = await context.params;
    await db.delete(services).where(eq(services.id, id));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}
