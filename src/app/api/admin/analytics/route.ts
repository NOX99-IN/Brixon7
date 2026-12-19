import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import {
  db,
  orders,
  orderItems,
  profiles,
  products,
  pageViews,
  productDownloads,
} from "@/db";
import { requireAdmin } from "@/lib/auth";
import {
  buildBucketKeys,
  mergeSeries,
  resolveRange,
  timeBucketSql,
} from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin("analytics");

    const { range, start, end, bucket } = resolveRange(
      req.nextUrl.searchParams.get("range")
    );

    const [
      visitorsRow,
      pageViewsRow,
      ordersByStatusRows,
      paidTotalRow,
      newCustomersRow,
      downloadsRow,
      visitorSeriesRows,
      pageViewSeriesRows,
      customerSeriesRows,
      topPages,
      topReferrers,
      productPerformance,
      topDownloads,
    ] = await Promise.all([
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
          status: orders.paymentStatus,
          count: sql<number>`count(*)`,
          total: sql<number>`coalesce(sum(${orders.totalInr}), 0)`,
        })
        .from(orders)
        .where(gte(orders.createdAt, start))
        .groupBy(orders.paymentStatus),
      db
        .select({
          total: sql<number>`coalesce(sum(${orders.totalInr}), 0)`,
          count: sql<number>`count(*)`,
        })
        .from(orders)
        .where(and(eq(orders.paymentStatus, "paid"), gte(orders.createdAt, start))),
      db
        .select({ count: sql<number>`count(*)` })
        .from(profiles)
        .where(and(eq(profiles.role, "customer"), gte(profiles.createdAt, start))),
      db
        .select({ count: sql<number>`count(*)` })
        .from(productDownloads)
        .where(gte(productDownloads.createdAt, start)),
      db
        .select({
          bucket: timeBucketSql(bucket, pageViews.createdAt),
          value: sql<number>`count(distinct ${pageViews.visitorId})`,
        })
        .from(pageViews)
        .where(gte(pageViews.createdAt, start))
        .groupBy(timeBucketSql(bucket, pageViews.createdAt)),
      db
        .select({
          bucket: timeBucketSql(bucket, pageViews.createdAt),
          value: sql<number>`count(*)`,
        })
        .from(pageViews)
        .where(gte(pageViews.createdAt, start))
        .groupBy(timeBucketSql(bucket, pageViews.createdAt)),
      db
        .select({
          bucket: timeBucketSql(bucket, profiles.createdAt),
          value: sql<number>`count(*)`,
        })
        .from(profiles)
        .where(and(eq(profiles.role, "customer"), gte(profiles.createdAt, start)))
        .groupBy(timeBucketSql(bucket, profiles.createdAt)),
      db
        .select({ path: pageViews.path, views: sql<number>`count(*)` })
        .from(pageViews)
        .where(gte(pageViews.createdAt, start))
        .groupBy(pageViews.path)
        .orderBy(desc(sql`count(*)`))
        .limit(10),
      db
        .select({
          referrer: sql<string>`coalesce(${pageViews.referrer}, 'Direct / None')`,
          visits: sql<number>`count(*)`,
        })
        .from(pageViews)
        .where(gte(pageViews.createdAt, start))
        .groupBy(sql`coalesce(${pageViews.referrer}, 'Direct / None')`)
        .orderBy(desc(sql`count(*)`))
        .limit(6),
      db
        .select({
          productId: orderItems.productId,
          productTitle: orderItems.productTitle,
          units: sql<number>`coalesce(sum(${orderItems.quantity}), 0)`,
          revenue: sql<number>`coalesce(sum(${orderItems.totalPriceInr}), 0)`,
        })
        .from(orderItems)
        .innerJoin(orders, eq(orderItems.orderId, orders.id))
        .where(and(eq(orders.paymentStatus, "paid"), gte(orders.createdAt, start)))
        .groupBy(orderItems.productId, orderItems.productTitle)
        .orderBy(desc(sql`coalesce(sum(${orderItems.totalPriceInr}), 0)`))
        .limit(8),
      db
        .select({
          productId: productDownloads.productId,
          downloads: sql<number>`count(*)`,
        })
        .from(productDownloads)
        .where(gte(productDownloads.createdAt, start))
        .groupBy(productDownloads.productId)
        .orderBy(desc(sql`count(*)`))
        .limit(8),
    ]);

    const keys = buildBucketKeys(start, end, bucket);

    const statusMap: Record<string, { count: number; total: number }> = {};
    for (const row of ordersByStatusRows) {
      statusMap[row.status] = {
        count: Number(row.count ?? 0),
        total: Number(row.total ?? 0),
      };
    }

    const downloadMap = new Map(
      topDownloads.map((d) => [d.productId, Number(d.downloads ?? 0)])
    );

    // Enrich product performance with live sales count + downloads
    const performanceWithMeta = await Promise.all(
      productPerformance.map(async (row) => {
        let downloads = downloadMap.get(row.productId || "") ?? 0;
        let salesCount = 0;
        if (row.productId) {
          const [prod] = await db
            .select({ salesCount: products.salesCount, slug: products.slug })
            .from(products)
            .where(eq(products.id, row.productId))
            .limit(1);
          salesCount = prod?.salesCount ?? 0;
        }
        return {
          productId: row.productId,
          productTitle: row.productTitle,
          units: Number(row.units ?? 0),
          revenue: Number(row.revenue ?? 0),
          downloads,
          salesCount,
        };
      })
    );

    const visitors = Number(visitorsRow[0]?.count ?? 0);
    const pageViewCount = Number(pageViewsRow[0]?.count ?? 0);
    const paidCount = Number(paidTotalRow[0]?.count ?? 0);
    const paidRevenue = Number(paidTotalRow[0]?.total ?? 0);

    return NextResponse.json({
      range,
      kpis: {
        visitors,
        pageViews: pageViewCount,
        paidOrders: paidCount,
        paidRevenueInr: paidRevenue,
        avgOrderValueInr: paidCount > 0 ? Math.round(paidRevenue / paidCount) : 0,
        newCustomers: Number(newCustomersRow[0]?.count ?? 0),
        productDownloads: Number(downloadsRow[0]?.count ?? 0),
        visitorToOrderRate: visitors > 0 ? Number(((paidCount / visitors) * 100).toFixed(2)) : 0,
        pagesPerVisitor:
          visitors > 0 ? Number((pageViewCount / visitors).toFixed(2)) : 0,
      },
      visitorSeries: mergeSeries(keys, visitorSeriesRows),
      pageViewSeries: mergeSeries(keys, pageViewSeriesRows),
      customerSeries: mergeSeries(keys, customerSeriesRows),
      statusBreakdown: {
        paid: statusMap.paid ?? { count: 0, total: 0 },
        pending: statusMap.pending ?? { count: 0, total: 0 },
        failed: statusMap.failed ?? { count: 0, total: 0 },
        refunded: statusMap.refunded ?? { count: 0, total: 0 },
      },
      topPages: topPages.map((p) => ({
        path: p.path,
        views: Number(p.views ?? 0),
      })),
      topReferrers: topReferrers.map((r) => ({
        referrer: r.referrer,
        visits: Number(r.visits ?? 0),
      })),
      productPerformance: performanceWithMeta,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("Admin analytics error:", err);
    return NextResponse.json(
      { error: "Failed to load analytics" },
      { status: 500 }
    );
  }
}
