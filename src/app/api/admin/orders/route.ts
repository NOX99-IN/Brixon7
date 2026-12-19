import { NextRequest, NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { db, orders, orderItems, payments } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { createRazorpayRefund, getRazorpayConfigStatus } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin("orders");
    const allOrders = await db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt));

    if (!allOrders.length) {
      return NextResponse.json({
        orders: [],
        razorpayConfigured: getRazorpayConfigStatus().isConfigured,
      });
    }

    const orderIds = allOrders.map((o) => o.id);
    const [items, allPayments] = await Promise.all([
      db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds)),
      db.select().from(payments).where(inArray(payments.orderId, orderIds)),
    ]);

    const itemMap = new Map<string, typeof items>();
    for (const item of items) {
      const list = itemMap.get(item.orderId) ?? [];
      list.push(item);
      itemMap.set(item.orderId, list);
    }

    const payMap = new Map<string, (typeof allPayments)[0]>();
    for (const pay of allPayments) {
      payMap.set(pay.orderId, pay);
    }

    return NextResponse.json({
      orders: allOrders.map((o) => ({
        ...o,
        items: itemMap.get(o.id) ?? [],
        payment: payMap.get(o.id) ?? null,
      })),
      razorpayConfigured: getRazorpayConfigStatus().isConfigured,
    });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireAdmin("orders");
    const body = await req.json();
    const { orderId, action, reason } = body as {
      orderId?: string;
      action?: string;
      reason?: string;
    };

    if (!orderId || action !== "refund") {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.paymentStatus !== "paid") {
      return NextResponse.json(
        { error: "Only verified paid orders can be refunded." },
        { status: 400 }
      );
    }

    const [pay] = await db
      .select()
      .from(payments)
      .where(eq(payments.orderId, order.id))
      .limit(1);

    if (!pay) {
      return NextResponse.json(
        { error: "Payment transaction record not found." },
        { status: 404 }
      );
    }

    let refundId = "free_cancelled";
    if (order.totalInr > 0) {
      if (!pay.razorpayPaymentId) {
        return NextResponse.json(
          { error: "Missing Razorpay payment ID for refund processing." },
          { status: 400 }
        );
      }
      const rzpRefund = await createRazorpayRefund({
        razorpayPaymentId: pay.razorpayPaymentId,
        amountInr: order.totalInr,
        notes: { orderNumber: order.orderNumber, reason: reason || "Admin refund" },
      });
      refundId = rzpRefund.id;
    }

    const now = new Date();
    await db
      .update(payments)
      .set({
        status: "refunded",
        refundId,
        refundedAt: now,
        updatedAt: now,
      })
      .where(eq(payments.id, pay.id));

    await db
      .update(orders)
      .set({
        status: "refunded",
        paymentStatus: "refunded",
        updatedAt: now,
      })
      .where(eq(orders.id, order.id));

    return NextResponse.json({
      ok: true,
      refundId,
      message: `Order ${order.orderNumber} refunded and digital access revoked.`,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Refund failed" },
      { status: 400 }
    );
  }
}
