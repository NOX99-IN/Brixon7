import { NextRequest, NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import {
  db,
  profiles,
  orders,
  orderItems,
  payments,
  conversations,
  messages,
} from "@/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Customer 360 view. Explicitly selects safe columns — never password hashes.
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin("customers");
    const { id } = await context.params;

    const [customer] = await db
      .select({
        id: profiles.id,
        fullName: profiles.fullName,
        email: profiles.email,
        phone: profiles.phone,
        company: profiles.company,
        website: profiles.website,
        bio: profiles.bio,
        role: profiles.role,
        emailVerified: profiles.emailVerified,
        createdAt: profiles.createdAt,
      })
      .from(profiles)
      .where(eq(profiles.id, id))
      .limit(1);

    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    const customerOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, id))
      .orderBy(desc(orders.createdAt));

    const orderIds = customerOrders.map((o) => o.id);
    const items = orderIds.length
      ? await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds))
      : [];
    const payRows = orderIds.length
      ? await db.select().from(payments).where(inArray(payments.orderId, orderIds))
      : [];

    const convRows = await db
      .select()
      .from(conversations)
      .where(eq(conversations.userId, id))
      .orderBy(desc(conversations.lastMessageAt));

    const convIds = convRows.map((c) => c.id);
    const msgs = convIds.length
      ? await db
          .select()
          .from(messages)
          .where(inArray(messages.conversationId, convIds))
          .orderBy(desc(messages.createdAt))
          .limit(100)
      : [];

    const itemsByOrder = new Map<string, typeof items>();
    for (const item of items) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }
    const payByOrder = new Map(payRows.map((p) => [p.orderId, p]));

    const purchasedMap = new Map<
      string,
      { productId: string | null; title: string; quantity: number; spentInr: number; orderId: string }
    >();
    for (const ord of customerOrders) {
      if (ord.paymentStatus !== "paid") continue;
      for (const item of itemsByOrder.get(ord.id) ?? []) {
        const key = item.productId || item.productTitle;
        const prev = purchasedMap.get(key);
        purchasedMap.set(key, {
          productId: item.productId,
          title: item.productTitle,
          quantity: (prev?.quantity ?? 0) + item.quantity,
          spentInr: (prev?.spentInr ?? 0) + item.totalPriceInr,
          orderId: ord.id,
        });
      }
    }

    const msgsByConv = new Map<string, typeof msgs>();
    for (const m of msgs) {
      const list = msgsByConv.get(m.conversationId) ?? [];
      list.push(m);
      msgsByConv.set(m.conversationId, list);
    }

    return NextResponse.json({
      customer,
      orders: customerOrders.map((o) => ({
        ...o,
        items: itemsByOrder.get(o.id) ?? [],
        payment: payByOrder.get(o.id) ?? null,
      })),
      purchasedProducts: Array.from(purchasedMap.values()),
      conversations: convRows.map((c) => ({
        ...c,
        messages: (msgsByConv.get(c.id) ?? []).slice(0, 20).reverse(),
      })),
    });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("Customer detail error:", err);
    return NextResponse.json(
      { error: "Failed to load customer profile" },
      { status: 500 }
    );
  }
}
