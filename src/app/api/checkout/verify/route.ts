import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import {
  db,
  carts,
  orders,
  orderItems,
  payments,
  products,
  coupons,
  couponRedemptions,
} from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { verifyRazorpayPaymentSignature } from "@/lib/razorpay";
import { sendTransactionalEmail } from "@/lib/email";
import { createNotification } from "@/lib/notifications";
import { recordCouponRedemption } from "@/lib/coupons";

const verifySchema = z.object({
  orderId: z.string().uuid(),
  razorpayOrderId: z.string().min(4),
  razorpayPaymentId: z.string().min(4),
  razorpaySignature: z.string().min(10),
  method: z.string().max(40).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment verification payload" },
        { status: 400 }
      );
    }

    const [order] = await db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.id, parsed.data.orderId),
          eq(orders.userId, user.id),
          eq(orders.razorpayOrderId, parsed.data.razorpayOrderId)
        )
      )
      .limit(1);

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.paymentStatus === "paid") {
      return NextResponse.json({
        ok: true,
        orderId: order.id,
        orderNumber: order.orderNumber,
        message: "Payment already verified.",
      });
    }

    // Backend HMAC-SHA256 verification — never trust frontend success alone
    const isValid = verifyRazorpayPaymentSignature({
      razorpayOrderId: parsed.data.razorpayOrderId,
      razorpayPaymentId: parsed.data.razorpayPaymentId,
      razorpaySignature: parsed.data.razorpaySignature,
    });

    if (!isValid) {
      await db
        .update(orders)
        .set({ status: "failed", paymentStatus: "failed", updatedAt: new Date() })
        .where(eq(orders.id, order.id));

      await db
        .update(payments)
        .set({
          razorpayPaymentId: parsed.data.razorpayPaymentId,
          status: "failed",
          failureReason: "Invalid HMAC-SHA256 signature verification",
          updatedAt: new Date(),
        })
        .where(eq(payments.orderId, order.id));

      await createNotification({
        type: "payment_failed",
        title: "Payment verification failed",
        message: `Signature mismatch for order ${order.orderNumber} (${order.customerEmail}).`,
        link: "orders",
      });

      return NextResponse.json(
        { error: "Payment signature verification failed. Downloads remain locked." },
        { status: 400 }
      );
    }

    const now = new Date();
    await db
      .update(orders)
      .set({ status: "completed", paymentStatus: "paid", paidAt: now, updatedAt: now })
      .where(eq(orders.id, order.id));

    await db
      .update(payments)
      .set({
        razorpayPaymentId: parsed.data.razorpayPaymentId,
        razorpaySignature: parsed.data.razorpaySignature,
        method: parsed.data.method || "razorpay",
        status: "captured",
        verifiedAt: now,
        updatedAt: now,
      })
      .where(eq(payments.orderId, order.id));

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));
    for (const item of items) {
      if (item.productId) {
        await db
          .update(products)
          .set({ salesCount: sql`${products.salesCount} + ${item.quantity}` })
          .where(eq(products.id, item.productId));
      }
    }

    // Redeem coupon once (idempotent guard against duplicate redemption records)
    if (order.couponCode) {
      const existingRedemption = await db
        .select({ id: couponRedemptions.id })
        .from(couponRedemptions)
        .where(eq(couponRedemptions.orderId, order.id))
        .limit(1);
      if (existingRedemption.length === 0) {
        const [couponRow] = await db
          .select({ id: coupons.id })
          .from(coupons)
          .where(eq(coupons.code, order.couponCode))
          .limit(1);
        if (couponRow) {
          await recordCouponRedemption({
            couponId: couponRow.id,
            orderId: order.id,
            userId: user.id,
            code: order.couponCode,
            discountInr: order.discountInr,
          });
        }
      }
    }

    await db.delete(carts).where(eq(carts.userId, user.id));

    await createNotification({
      type: "payment_success",
      title: "Payment verified",
      message: `Order ${order.orderNumber} paid ₹${order.totalInr.toLocaleString("en-IN")} by ${order.customerName}. Downloads unlocked.`,
      link: "orders",
      metadata: { orderId: order.id, paymentId: parsed.data.razorpayPaymentId },
    });

    await createNotification({
      type: "product_purchase",
      title: "Digital product purchased",
      message: `${order.customerName} purchased ${items
        .map((i) => i.productTitle)
        .join(", ")}.`,
      link: "products",
    });

    await sendTransactionalEmail({
      to: order.customerEmail,
      subject: `Payment Confirmed & Downloads Unlocked — ${order.orderNumber}`,
      html: `<p>Hi ${order.customerName},</p><p>Your payment (${parsed.data.razorpayPaymentId}) for order <strong>${order.orderNumber}</strong> has been verified. Your digital downloads are now available in your Dashboard.</p>`,
    });

    return NextResponse.json({
      ok: true,
      orderId: order.id,
      orderNumber: order.orderNumber,
      message: "Payment verified! Your digital downloads are now unlocked.",
    });
  } catch (err) {
    console.error("Verify payment error:", err);
    return NextResponse.json(
      { error: "Payment verification failed" },
      { status: 500 }
    );
  }
}
