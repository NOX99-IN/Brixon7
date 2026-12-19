import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { validateCouponForAmount } from "@/lib/coupons";
import { checkRateLimit } from "@/lib/utils";

export const dynamic = "force-dynamic";

const schema = z.object({
  code: z.string().min(2).max(40),
  amountInr: z.number().int().min(0),
});

/**
 * Secure server-side coupon preview. The authoritative discount is always
 * recomputed again during order creation.
 */
export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`coupon:${ip}`, 25, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { valid: false, error: "Too many attempts. Please wait a moment." },
        { status: 429 }
      );
    }

    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { valid: false, error: "Enter a valid coupon code." },
        { status: 400 }
      );
    }

    const result = await validateCouponForAmount(
      parsed.data.code,
      parsed.data.amountInr
    );
    if (!result.ok) {
      return NextResponse.json({ valid: false, error: result.error });
    }

    return NextResponse.json({
      valid: true,
      code: result.coupon.code,
      discountInr: result.discountInr,
      discountType: result.coupon.discountType,
      discountValue: result.coupon.discountValue,
    });
  } catch (err) {
    console.error("Coupon validation error:", err);
    return NextResponse.json(
      { valid: false, error: "Could not validate coupon." },
      { status: 500 }
    );
  }
}
