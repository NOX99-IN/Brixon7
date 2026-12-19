import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db, profiles, orders, conversations } from "@/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin("customers");
    const [allUsers, allOrders, allConvs] = await Promise.all([
      db
        .select({
          id: profiles.id,
          email: profiles.email,
          fullName: profiles.fullName,
          phone: profiles.phone,
          company: profiles.company,
          role: profiles.role,
          emailVerified: profiles.emailVerified,
          createdAt: profiles.createdAt,
        })
        .from(profiles)
        .orderBy(desc(profiles.createdAt)),
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(conversations),
    ]);

    const ordersByUser = new Map<string, typeof allOrders>();
    for (const o of allOrders) {
      const arr = ordersByUser.get(o.userId) ?? [];
      arr.push(o);
      ordersByUser.set(o.userId, arr);
    }

    const convCountByUser = new Map<string, number>();
    for (const c of allConvs) {
      if (c.userId) {
        convCountByUser.set(c.userId, (convCountByUser.get(c.userId) ?? 0) + 1);
      }
    }

    return NextResponse.json({
      customers: allUsers.map((u) => {
        const userOrders = ordersByUser.get(u.id) ?? [];
        const totalSpentInr = userOrders
          .filter((o) => o.paymentStatus === "paid")
          .reduce((sum, o) => sum + o.totalInr, 0);
        return {
          ...u,
          orderCount: userOrders.length,
          totalSpentInr,
          supportThreads: convCountByUser.get(u.id) ?? 0,
          recentOrders: userOrders.slice(0, 5),
        };
      }),
    });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}
