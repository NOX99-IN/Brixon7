import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gte, like, notInArray, sql } from "drizzle-orm";
import {
  db,
  orders,
  profiles,
  products,
  projects,
  services,
  serviceInquiries,
  contactMessages,
  pageViews,
} from "@/db";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";
import {
  buildBucketKeys,
  mergeSeries,
  resolveRange,
  timeBucketSql,
} from "@/lib/analytics";

export const dynamic = "force-dynamic";

const CLOSED_INQUIRY_STATUSES = ["completed", "rejected", "archived"];

export async function GET(req: NextRequest) {
  try {
    await requireAdmin("dashboard");
    await ensureSeeded();

    const { range, start, end, bucket } = resolveRange(
      req.nextUrl.searchParams.get("range")
    );

    const [
      revenueRow,
      ordersRow,
      customersTotalRow,
      newCustomersRow,
      productCountRow,
      projectCountRow,
      serviceCountRow,
      serviceInqRow,
      contactInqRow,
      visitorsRow,
      pageViewRow,
      revenueSeriesRows,
      ordersSeriesRows,
      visitorSeriesRows,
      recentOrders,
      recentCustomers,
      popularProducts,
      topProjectViews,
      latestServiceInq,
      latestContacts,
    ] = await Promise.all([
      db
        .select({
          total: sql<number>`coalesce(sum(${orders.totalInr}), 0)`,
          count: sql<number>`count(*)`,
        })
        .from(orders)
        .where(and(eq(orders.paymentStatus, "paid"), gte(orders.createdAt, start))),
      db
        .select({ count: sql<number>`count(*)` })
        .from(orders)
        .where(gte(orders.createdAt, start)),
      db
        .select({ count: sql<number>`count(*)` })
        .from(profiles)
        .where(eq(profiles.role, "customer")),
      db
        .select({ count: sql<number>`count(*)` })
        .from(profiles)
        .where(and(eq(profiles.role, "customer"), gte(profiles.createdAt, start))),
      db.select({ count: sql<number>`count(*)` }).from(products),
      db.select({ count: sql<number>`count(*)` }).from(projects),
      db.select({ count: sql<number>`count(*)` }).from(services),
      db
        .select({ count: sql<number>`count(*)` })
        .from(serviceInquiries)
        .where(notInArray(serviceInquiries.status, CLOSED_INQUIRY_STATUSES)),
      db
        .select({ count: sql<number>`count(*)` })
        .from(contactMessages)
        .where(notInArray(contactMessages.status, CLOSED_INQUIRY_STATUSES)),
      db
        .select({ count: sql<number>`count(distinct ${pageViews.visitorId})` })
        .from(pageViews)
        .where(gte(pageViews.createdAt, start)),
      db
        .select({ count: sql<number>`count(*)` })
        .from(pageViews)
        .where(gte(pageViews.createdAt, start)),
      db
        .select({
          bucket: timeBucketSql(bucket, orders.createdAt),
          value: sql<number>`coalesce(sum(${orders.totalInr}), 0)`,
        })
        .from(orders)
        .where(and(eq(orders.paymentStatus, "paid"), gte(orders.createdAt, start)))
        .groupBy(timeBucketSql(bucket, orders.createdAt)),
      db
        .select({
          bucket: timeBucketSql(bucket, orders.createdAt),
          value: sql<number>`count(*)`,
        })
        .from(orders)
        .where(gte(orders.createdAt, start))
        .groupBy(timeBucketSql(bucket, orders.createdAt)),
      db
        .select({
          bucket: timeBucketSql(bucket, pageViews.createdAt),
          value: sql<number>`count(*)`,
        })
        .from(pageViews)
        .where(gte(pageViews.createdAt, start))
        .groupBy(timeBucketSql(bucket, pageViews.createdAt)),
      db
        .select()
        .from(orders)
        .orderBy(desc(orders.createdAt))
        .limit(6),
      db
        .select({
          id: profiles.id,
          fullName: profiles.fullName,
          email: profiles.email,
          createdAt: profiles.createdAt,
          emailVerified: profiles.emailVerified,
        })
        .from(profiles)
        .where(eq(profiles.role, "customer"))
        .orderBy(desc(profiles.createdAt))
        .limit(5),
      db
        .select({
          id: products.id,
          title: products.title,
          thumbnailUrl: products.thumbnailUrl,
          slug: products.slug,
          salesCount: products.salesCount,
          priceInr: products.priceInr,
          discountPriceInr: products.discountPriceInr,
        })
        .from(products)
        .orderBy(desc(products.salesCount), desc(products.createdAt))
        .limit(5),
      db
        .select({
          path: pageViews.path,
          views: sql<number>`count(*)`,
        })
        .from(pageViews)
        .where(
          and(like(pageViews.path, "/applications/%"), gte(pageViews.createdAt, start))
        )
        .groupBy(pageViews.path)
        .orderBy(desc(sql`count(*)`))
        .limit(5),
      db
        .select()
        .from(serviceInquiries)
        .orderBy(desc(serviceInquiries.createdAt))
        .limit(4),
      db
        .select()
        .from(contactMessages)
        .orderBy(desc(contactMessages.createdAt))
        .limit(4),
    ]);

    const keys = buildBucketKeys(start, end, bucket);

    // Map application view paths to project titles (real traffic data)
    const topProjects = await Promise.all(
      topProjectViews.map(async (row) => {
        const slug = row.path.replace("/applications/", "").split("/")[0];
        const [proj] = await db
          .select({ title: projects.title, slug: projects.slug })
          .from(projects)
          .where(eq(projects.slug, slug))
          .limit(1);
        return {
          title: proj?.title || slug || "Application",
          slug: proj?.slug || slug,
          views: Number(row.views ?? 0),
        };
      })
    );

    const latestInquiries = [
      ...latestServiceInq.map((i) => ({
        id: i.id,
        kind: "service" as const,
        name: i.customerName,
        email: i.email,
        subject: i.requiredService,
        status: i.status,
        createdAt: i.createdAt,
      })),
      ...latestContacts.map((c) => ({
        id: c.id,
        kind: "contact" as const,
        name: c.name,
        email: c.email,
        subject: c.subject,
        status: c.status,
        createdAt: c.createdAt,
      })),
    ]
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 6);

    return NextResponse.json({
      range,
      metrics: {
        totalRevenueInr: Number(revenueRow[0]?.total ?? 0),
        paidOrdersInRange: Number(revenueRow[0]?.count ?? 0),
        totalOrdersInRange: Number(ordersRow[0]?.count ?? 0),
        totalCustomers: Number(customersTotalRow[0]?.count ?? 0),
        newCustomersInRange: Number(newCustomersRow[0]?.count ?? 0),
        totalProducts: Number(productCountRow[0]?.count ?? 0),
        totalApplications: Number(projectCountRow[0]?.count ?? 0),
        totalServices: Number(serviceCountRow[0]?.count ?? 0),
        pendingInquiries:
          Number(serviceInqRow[0]?.count ?? 0) + Number(contactInqRow[0]?.count ?? 0),
        visitorsInRange: Number(visitorsRow[0]?.count ?? 0),
        pageViewsInRange: Number(pageViewRow[0]?.count ?? 0),
      },
      revenueSeries: mergeSeries(keys, revenueSeriesRows),
      ordersSeries: mergeSeries(keys, ordersSeriesRows),
      visitorSeries: mergeSeries(keys, visitorSeriesRows),
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        customerEmail: o.customerEmail,
        totalInr: o.totalInr,
        status: o.status,
        paymentStatus: o.paymentStatus,
        createdAt: o.createdAt,
      })),
      recentCustomers,
      latestInquiries,
      popularProducts,
      topProjects,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("Admin overview error:", err);
    return NextResponse.json(
      { error: "Failed to load admin overview" },
      { status: 500 }
    );
  }
}
