import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, coupons } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { sanitizeText } from "@/lib/utils";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("coupons");
    const { id } = await context.params;
    const body = await req.json();

    const updateFields: Record<string, unknown> = { updatedAt: new Date() };
    if (body.isActive !== undefined) updateFields.isActive = Boolean(body.isActive);
    if (body.description !== undefined)
      updateFields.description = body.description
        ? sanitizeText(body.description, 250)
        : null;
    if (body.discountValue !== undefined)
      updateFields.discountValue = Math.max(1, Number(body.discountValue));
    if (body.minOrderInr !== undefined)
      updateFields.minOrderInr = Math.max(0, Number(body.minOrderInr));
    if (body.maxDiscountInr !== undefined)
      updateFields.maxDiscountInr =
        body.maxDiscountInr === null || body.maxDiscountInr === ""
          ? null
          : Math.max(1, Number(body.maxDiscountInr));
    if (body.usageLimit !== undefined)
      updateFields.usageLimit =
        body.usageLimit === null || body.usageLimit === ""
          ? null
          : Math.max(1, Number(body.usageLimit));
    if (body.expiresAt !== undefined)
      updateFields.expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;

    const [updated] = await db
      .update(coupons)
      .set(updateFields)
      .where(eq(coupons.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Coupon not found" }, { status: 404 });
    }
    return NextResponse.json({ coupon: updated });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("coupons");
    const { id } = await context.params;
    await db.delete(coupons).where(eq(coupons.id, id));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}
