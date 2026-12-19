import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { db, coupons, couponRedemptions } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { normalizeCouponCode } from "@/lib/coupons";
import { sanitizeText } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin("coupons");
    const [rows, redemptions] = await Promise.all([
      db.select().from(coupons).orderBy(desc(coupons.createdAt)),
      db
        .select({
          id: couponRedemptions.id,
          couponId: couponRedemptions.couponId,
          code: couponRedemptions.code,
          orderId: couponRedemptions.orderId,
          discountInr: couponRedemptions.discountInr,
          createdAt: couponRedemptions.createdAt,
        })
        .from(couponRedemptions)
        .orderBy(desc(couponRedemptions.createdAt))
        .limit(50),
    ]);
    return NextResponse.json({ coupons: rows, redemptions });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

const createSchema = z.object({
  code: z.string().min(2, "Code must be at least 2 characters").max(40),
  description: z.string().max(250).optional().nullable(),
  discountType: z.enum(["percentage", "fixed"]),
  discountValue: z.number().int().min(1, "Discount value must be at least 1"),
  minOrderInr: z.number().int().min(0).default(0),
  maxDiscountInr: z.number().int().min(1).nullable().optional(),
  expiresAt: z.string().nullable().optional(),
  usageLimit: z.number().int().min(1).nullable().optional(),
  isActive: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  try {
    await requireAdmin("coupons");
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid coupon data" },
        { status: 400 }
      );
    }

    const code = normalizeCouponCode(parsed.data.code);
    if (!/^[A-Z0-9_-]+$/.test(code)) {
      return NextResponse.json(
        { error: "Coupon code can only contain letters, numbers, - and _." },
        { status: 400 }
      );
    }

    const existing = await db
      .select({ id: coupons.id })
      .from(coupons)
      .where(eq(coupons.code, code))
      .limit(1);
    if (existing.length > 0) {
      return NextResponse.json(
        { error: "A coupon with this code already exists." },
        { status: 409 }
      );
    }

    if (parsed.data.discountType === "percentage" && parsed.data.discountValue > 100) {
      return NextResponse.json(
        { error: "Percentage discount cannot exceed 100%." },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(coupons)
      .values({
        code,
        description: parsed.data.description
          ? sanitizeText(parsed.data.description, 250)
          : null,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        minOrderInr: parsed.data.minOrderInr,
        maxDiscountInr: parsed.data.maxDiscountInr ?? null,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
        usageLimit: parsed.data.usageLimit ?? null,
        isActive: parsed.data.isActive,
      })
      .returning();

    return NextResponse.json({ coupon: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("Create coupon error:", err);
    return NextResponse.json({ error: "Failed to create coupon" }, { status: 500 });
  }
}
