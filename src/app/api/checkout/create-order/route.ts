import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, carts, orders, orderItems, payments, products } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { createRazorpayOrder, getRazorpayConfigStatus } from "@/lib/razorpay";
import { generateOrderNumber, sanitizeText } from "@/lib/utils";
import { sendTransactionalEmail } from "@/lib/email";
import { validateCouponForAmount, recordCouponRedemption } from "@/lib/coupons";
import { createNotification } from "@/lib/notifications";

const checkoutSchema = z.object({
  productIds: z.array(z.string().uuid()).optional(),
  customerName: z.string().min(2).max(120).optional(),
  customerPhone: z.string().max(30).optional(),
  notes: z.string().max(500).optional(),
  couponCode: z.string().max(40).optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication is required to complete checkout." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid checkout request" },
        { status: 400 }
      );
    }

    let lineProducts: { product: typeof products.$inferSelect; quantity: number }[] = [];

    if (parsed.data.productIds && parsed.data.productIds.length > 0) {
      const uniqueIds = Array.from(new Set(parsed.data.productIds));
      const found = await db
        .select()
        .from(products)
        .where(and(inArray(products.id, uniqueIds), eq(products.isPublished, true)));
      lineProducts = found.map((p) => ({ product: p, quantity: 1 }));
    } else {
      const cartRows = await db
        .select({ cart: carts, product: products })
        .from(carts)
        .innerJoin(products, eq(carts.productId, products.id))
        .where(and(eq(carts.userId, user.id), eq(products.isPublished, true)));
      lineProducts = cartRows.map((r) => ({
        product: r.product,
        quantity: r.cart.quantity,
      }));
    }

    if (lineProducts.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty. Add a digital product first." },
        { status: 400 }
      );
    }

    let subtotalInr = 0;
    let productTotalInr = 0;

    const preparedItems = lineProducts.map(({ product, quantity }) => {
      const unitPrice =
        product.discountPriceInr !== null && product.discountPriceInr >= 0
          ? product.discountPriceInr
          : product.priceInr;
      subtotalInr += product.priceInr * quantity;
      productTotalInr += unitPrice * quantity;
      return {
        productId: product.id,
        productTitle: product.title,
        productThumbnail: product.thumbnailUrl,
        unitPriceInr: unitPrice,
        quantity,
        totalPriceInr: unitPrice * quantity,
      };
    });

    const productDiscountInr = Math.max(0, subtotalInr - productTotalInr);

    // Server-side coupon validation (never trust client discount amounts)
    let couponDiscountInr = 0;
    let appliedCoupon: { id: string; code: string } | null = null;
    if (parsed.data.couponCode && parsed.data.couponCode.trim()) {
      const couponResult = await validateCouponForAmount(
        parsed.data.couponCode,
        productTotalInr
      );
      if (!couponResult.ok) {
        return NextResponse.json({ error: couponResult.error }, { status: 400 });
      }
      couponDiscountInr = couponResult.discountInr;
      appliedCoupon = { id: couponResult.coupon.id, code: couponResult.coupon.code };
    }

    const totalInr = Math.max(0, productTotalInr - couponDiscountInr);
    const discountInr = productDiscountInr + couponDiscountInr;

    const orderNumber = generateOrderNumber();
    const customerName = sanitizeText(parsed.data.customerName || user.fullName, 120);
    const customerPhone =
      sanitizeText(parsed.data.customerPhone || user.phone || "", 30) || null;
    const notes = parsed.data.notes ? sanitizeText(parsed.data.notes, 500) : null;

    // CASE 1: Fully discounted / free order — verified server-side, unlocked immediately
    if (totalInr === 0) {
      const [createdOrder] = await db
        .insert(orders)
        .values({
          orderNumber,
          userId: user.id,
          status: "completed",
          paymentStatus: "paid",
          subtotalInr,
          discountInr,
          couponCode: appliedCoupon?.code ?? null,
          totalInr: 0,
          currency: "INR",
          customerName,
          customerEmail: user.email,
          customerPhone,
          notes,
          paidAt: new Date(),
        })
        .returning();

      for (const item of preparedItems) {
        await db.insert(orderItems).values({ orderId: createdOrder.id, ...item });
        await db
          .update(products)
          .set({ salesCount: sql`${products.salesCount} + ${item.quantity}` })
          .where(eq(products.id, item.productId));
      }

      if (appliedCoupon) {
        await recordCouponRedemption({
          couponId: appliedCoupon.id,
          orderId: createdOrder.id,
          userId: user.id,
          code: appliedCoupon.code,
          discountInr: couponDiscountInr,
        });
      }

      await db.insert(payments).values({
        orderId: createdOrder.id,
        userId: user.id,
        provider: appliedCoupon ? "coupon" : "free",
        method: appliedCoupon ? "coupon" : "free",
        amountInr: 0,
        currency: "INR",
        status: "captured",
        verifiedAt: new Date(),
      });

      await db.delete(carts).where(eq(carts.userId, user.id));

      await createNotification({
        type: "product_purchase",
        title: "New product claim",
        message: `${customerName} (${user.email}) claimed ${preparedItems
          .map((i) => i.productTitle)
          .join(", ")} via order ${orderNumber}.`,
        link: "orders",
      });

      await sendTransactionalEmail({
        to: user.email,
        subject: `Order Confirmed: ${orderNumber}`,
        html: `<p>Hi ${customerName},</p><p>Your order <strong>${orderNumber}</strong> is now unlocked in your Download Library.</p>`,
      });

      return NextResponse.json({
        mode: "free_completed",
        orderId: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        totalInr: 0,
        discountInr,
        couponDiscountInr,
        message: "Order confirmed! Your digital download is unlocked in your library.",
      });
    }

    // CASE 2: Paid order — requires real Razorpay order + backend HMAC verification
    const rzpConfig = getRazorpayConfigStatus();

    const [createdOrder] = await db
      .insert(orders)
      .values({
        orderNumber,
        userId: user.id,
        status: "pending",
        paymentStatus: "pending",
        subtotalInr,
        discountInr,
        couponCode: appliedCoupon?.code ?? null,
        totalInr,
        currency: "INR",
        customerName,
        customerEmail: user.email,
        customerPhone,
        notes,
      })
      .returning();

    for (const item of preparedItems) {
      await db.insert(orderItems).values({ orderId: createdOrder.id, ...item });
    }

    await createNotification({
      type: "order",
      title: "New order initiated",
      message: `${customerName} started checkout for order ${orderNumber} (₹${totalInr.toLocaleString("en-IN")}).`,
      link: "orders",
      metadata: { orderId: createdOrder.id, couponCode: appliedCoupon?.code ?? null },
    });

    if (!rzpConfig.isConfigured) {
      await db.insert(payments).values({
        orderId: createdOrder.id,
        userId: user.id,
        provider: "razorpay",
        amountInr: totalInr,
        currency: "INR",
        status: "created",
        failureReason: "Razorpay API keys not yet configured on server",
      });

      return NextResponse.json({
        mode: "razorpay_unconfigured",
        requiresRazorpayConfig: true,
        orderId: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        totalInr,
        couponDiscountInr,
        message:
          "Order saved as Pending. Live Razorpay credentials (RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET) must be configured in environment variables to open Razorpay checkout and verify payment.",
      });
    }

    const rzpOrder = await createRazorpayOrder({
      amountInr: totalInr,
      receipt: orderNumber,
      notes: {
        orderId: createdOrder.id,
        orderNumber,
        customerEmail: user.email,
        couponCode: appliedCoupon?.code ?? "",
      },
    });

    await db
      .update(orders)
      .set({ razorpayOrderId: rzpOrder.id, updatedAt: new Date() })
      .where(eq(orders.id, createdOrder.id));

    await db.insert(payments).values({
      orderId: createdOrder.id,
      userId: user.id,
      provider: "razorpay",
      razorpayOrderId: rzpOrder.id,
      amountInr: totalInr,
      currency: "INR",
      status: "created",
      rawPayload: rzpOrder,
    });

    return NextResponse.json({
      mode: "razorpay",
      orderId: createdOrder.id,
      orderNumber: createdOrder.orderNumber,
      razorpayOrderId: rzpOrder.id,
      razorpayKeyId: rzpConfig.publicKeyId,
      amountPaise: rzpOrder.amount,
      currency: rzpOrder.currency,
      couponDiscountInr,
      customer: {
        name: customerName,
        email: user.email,
        contact: customerPhone || "",
      },
    });
  } catch (err) {
    console.error("Checkout create-order error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to initialize checkout order",
      },
      { status: 500 }
    );
  }
}
