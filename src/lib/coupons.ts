import { eq, sql } from "drizzle-orm";
import { db, coupons, couponRedemptions } from "@/db";

/**
 * Records a verified coupon redemption and increments usage atomically.
 * Only ever called after the order is verified as paid / completed.
 */
export async function recordCouponRedemption(params: {
  couponId: string;
  orderId: string;
  userId: string | null;
  code: string;
  discountInr: number;
}): Promise<void> {
  try {
    await db.insert(couponRedemptions).values({
      couponId: params.couponId,
      orderId: params.orderId,
      userId: params.userId,
      code: params.code,
      discountInr: params.discountInr,
    });
    await db
      .update(coupons)
      .set({
        usedCount: sql`${coupons.usedCount} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(coupons.id, params.couponId));
  } catch (err) {
    console.error("Coupon redemption write failed:", err);
  }
}

export type CouponRecord = typeof coupons.$inferSelect;

export type CouponValidationResult =
  | { ok: true; coupon: CouponRecord; discountInr: number }
  | { ok: false; error: string };

export function normalizeCouponCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

/**
 * Server-side coupon validation. Never trust client-side discount amounts.
 */
export async function validateCouponForAmount(
  rawCode: string,
  amountInr: number
): Promise<CouponValidationResult> {
  const code = normalizeCouponCode(rawCode);
  if (!code) return { ok: false, error: "Please enter a coupon code." };

  const [coupon] = await db
    .select()
    .from(coupons)
    .where(eq(coupons.code, code))
    .limit(1);

  if (!coupon) return { ok: false, error: "This coupon code does not exist." };
  if (!coupon.isActive)
    return { ok: false, error: "This coupon is currently inactive." };
  if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now())
    return { ok: false, error: "This coupon has expired." };
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit)
    return { ok: false, error: "This coupon has reached its usage limit." };
  if (amountInr < coupon.minOrderInr)
    return {
      ok: false,
      error: `Minimum order value for this coupon is ₹${coupon.minOrderInr.toLocaleString("en-IN")}.`,
    };

  let discountInr =
    coupon.discountType === "percentage"
      ? Math.floor((amountInr * coupon.discountValue) / 100)
      : coupon.discountValue;

  if (
    coupon.discountType === "percentage" &&
    coupon.maxDiscountInr !== null &&
    coupon.maxDiscountInr > 0
  ) {
    discountInr = Math.min(discountInr, coupon.maxDiscountInr);
  }

  discountInr = Math.max(0, Math.min(discountInr, amountInr));
  if (discountInr <= 0)
    return { ok: false, error: "This coupon does not reduce your order total." };

  return { ok: true, coupon, discountInr };
}
