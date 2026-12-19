"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Eye,
  MousePointerClick,
  Users,
  Download,
  Percent,
  IndianRupee,
  RefreshCw,
  Globe,
} from "lucide-react";
import {
  EmptyState,
  LoadingBlock,
  RangeFilter,
  StatCard,
  type RangeValue,
} from "./ui";
import { AreaChart, BarChart, HBarList } from "./charts";
import { formatCurrencyAlways, formatINR } from "@/lib/utils";

interface AnalyticsData {
  range: string;
  kpis: {
    visitors: number;
    pageViews: number;
    paidOrders: number;
    paidRevenueInr: number;
    avgOrderValueInr: number;
    newCustomers: number;
    productDownloads: number;
    visitorToOrderRate: number;
    pagesPerVisitor: number;
  };
  visitorSeries: { label: string; value: number }[];
  pageViewSeries: { label: string; value: number }[];
  customerSeries: { label: string; value: number }[];
  statusBreakdown: Record<string, { count: number; total: number }>;
  topPages: { path: string; views: number }[];
  topReferrers: { referrer: string; visits: number }[];
  productPerformance: {
    productId: string | null;
    productTitle: string;
    units: number;
    revenue: number;
    downloads: number;
    salesCount: number;
  }[];
}

export function AdminAnalyticsTab() {
  const [range, setRange] = useState<RangeValue>("30d");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (r: RangeValue) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics?range=${r}`, { cache: "no-store" });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(range);
  }, [range, load]);

  if (loading && !data) return <LoadingBlock label="Computing website analytics..." />;
  if (!data) {
    return (
      <EmptyState
        title="Analytics unavailable"
        description="The analytics endpoint returned no data."
      />
    );
  }

  const { kpis, statusBreakdown } = data;
  const hasTraffic = kpis.pageViews > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
            Website Analytics
          </h2>
          <p className="text-xs text-slate-400">
            First-party visitor, page view, sales and conversion data recorded
            directly in PostgreSQL.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <RangeFilter value={range} onChange={setRange} />
          <button
            type="button"
            onClick={() => load(range)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-300 hover:text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Website Visitors"
          value={kpis.visitors.toLocaleString("en-IN")}
          hint="Unique visitor IDs in range"
          icon={<Users className="h-4 w-4 text-violet-400" />}
        />
        <StatCard
          label="Page Views"
          value={kpis.pageViews.toLocaleString("en-IN")}
          hint={`${kpis.pagesPerVisitor} pages per visitor`}
          icon={<Eye className="h-4 w-4 text-blue-400" />}
        />
        <StatCard
          label="Paid Orders"
          value={kpis.paidOrders.toLocaleString("en-IN")}
          hint={`${kpis.visitorToOrderRate}% visitor → order rate`}
          icon={<MousePointerClick className="h-4 w-4 text-emerald-400" />}
        />
        <StatCard
          label="Avg. Order Value"
          value={formatINR(kpis.avgOrderValueInr)}
          hint={`${formatCurrencyAlways(kpis.paidRevenueInr)} verified revenue`}
          icon={<IndianRupee className="h-4 w-4 text-emerald-400" />}
          accent="text-emerald-300"
        />
        <StatCard
          label="New Customers"
          value={kpis.newCustomers.toLocaleString("en-IN")}
          hint="Registrations in range"
          icon={<Users className="h-4 w-4 text-cyan-400" />}
        />
        <StatCard
          label="Product Downloads"
          value={kpis.productDownloads.toLocaleString("en-IN")}
          hint="Verified signed downloads served"
          icon={<Download className="h-4 w-4 text-blue-400" />}
        />
        <StatCard
          label="Conversion Rate"
          value={`${kpis.visitorToOrderRate}%`}
          hint="Visitors who completed payment"
          icon={<Percent className="h-4 w-4 text-amber-400" />}
          accent="text-amber-300"
        />
        <StatCard
          label="Sales Performance"
          value={formatCurrencyAlways(
            statusBreakdown.paid?.total ?? 0
          )}
          hint="Paid order value in range"
          icon={<Globe className="h-4 w-4 text-violet-400" />}
        />
      </div>

      {!hasTraffic && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          Visitor tracking is live. Traffic will populate Charts and Popular
          Pages as soon as guests browse the public website (recorded in the
          <span className="font-mono"> page_views </span> table).
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="glass-panel rounded-2xl p-5 lg:col-span-7">
          <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
            Visitor Trend
          </h3>
          <p className="mb-4 mt-0.5 text-[11px] text-slate-500">
            Unique visitors over time
          </p>
          <AreaChart data={data.visitorSeries} color="#8B5CF6" />
        </div>
        <div className="glass-panel rounded-2xl p-5 lg:col-span-5">
          <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
            Page Views
          </h3>
          <p className="mb-4 mt-0.5 text-[11px] text-slate-500">
            Total pages viewed per bucket
          </p>
          <BarChart data={data.pageViewSeries} color="#3B82F6" />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="glass-panel rounded-2xl p-5 lg:col-span-4">
          <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
            Customer Growth
          </h3>
          <p className="mb-4 mt-0.5 text-[11px] text-slate-500">
            New registrations per bucket
          </p>
          <AreaChart data={data.customerSeries} color="#22D3EE" />
        </div>

        <div className="glass-panel rounded-2xl p-5 lg:col-span-4">
          <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
            Popular Pages
          </h3>
          <div className="mt-4">
            <HBarList
              items={data.topPages.map((p) => ({
                label: p.path,
                value: p.views,
                sublabel: "views",
              }))}
            />
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 lg:col-span-4">
          <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
            Traffic Sources
          </h3>
          <div className="mt-4">
            <HBarList
              items={data.topReferrers.map((r) => ({
                label: r.referrer,
                value: r.visits,
                sublabel: "visits",
              }))}
              color="from-emerald-600 to-cyan-400"
            />
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
            Payment & Sales Performance
          </h3>
          <p className="text-[11px] text-slate-500">
            Reconciliation by payment status (selected range)
          </p>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          {(["paid", "pending", "failed", "refunded"] as const).map((key) => (
            <div
              key={key}
              className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {key}
              </p>
              <p className="mt-1.5 font-mono text-xl font-bold text-white">
                {statusBreakdown[key]?.count ?? 0}
              </p>
              <p className="mt-1 font-mono text-[11px] text-slate-400">
                {formatINR(statusBreakdown[key]?.total ?? 0)}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-5">
        <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
          Product Performance
        </h3>
        <p className="mb-4 mt-0.5 text-[11px] text-slate-500">
          Verified paid sales, revenue and download activity in range
        </p>
        {data.productPerformance.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            No verified paid product sales in this period yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="pb-2.5 pr-4">Product</th>
                  <th className="pb-2.5 pr-4">Units</th>
                  <th className="pb-2.5 pr-4">Revenue</th>
                  <th className="pb-2.5 pr-4">Downloads</th>
                  <th className="pb-2.5">Lifetime Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {data.productPerformance.map((p, i) => (
                  <tr key={`${p.productId || p.productTitle}-${i}`}>
                    <td className="py-2.5 pr-4 font-medium text-white">
                      {p.productTitle}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-slate-200">{p.units}</td>
                    <td className="py-2.5 pr-4 font-mono text-emerald-300">
                      {formatINR(p.revenue)}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-blue-300">
                      {p.downloads}
                    </td>
                    <td className="py-2.5 font-mono text-slate-300">{p.salesCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
