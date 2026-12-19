"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  IndianRupee,
  ShoppingBag,
  Users,
  Package,
  Layers,
  Briefcase,
  Inbox,
  Eye,
  RefreshCw,
  TrendingUp,
  ArrowUpRight,
} from "lucide-react";
import {
  LoadingBlock,
  RangeFilter,
  StatCard,
  StatusPill,
  type RangeValue,
} from "./ui";
import { AreaChart, BarChart, HBarList } from "./charts";
import { formatCurrencyAlways, formatINR } from "@/lib/utils";

interface OverviewData {
  range: string;
  metrics: {
    totalRevenueInr: number;
    paidOrdersInRange: number;
    totalOrdersInRange: number;
    totalCustomers: number;
    newCustomersInRange: number;
    totalProducts: number;
    totalApplications: number;
    totalServices: number;
    pendingInquiries: number;
    visitorsInRange: number;
    pageViewsInRange: number;
  };
  revenueSeries: { label: string; value: number }[];
  ordersSeries: { label: string; value: number }[];
  visitorSeries: { label: string; value: number }[];
  recentOrders: {
    id: string;
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    totalInr: number;
    status: string;
    paymentStatus: string;
    createdAt: string;
  }[];
  recentCustomers: {
    id: string;
    fullName: string;
    email: string;
    createdAt: string;
    emailVerified: boolean;
  }[];
  latestInquiries: {
    id: string;
    kind: "service" | "contact";
    name: string;
    email: string;
    subject: string;
    status: string;
    createdAt: string;
  }[];
  popularProducts: {
    id: string;
    title: string;
    thumbnailUrl: string;
    slug: string;
    salesCount: number;
    priceInr: number;
    discountPriceInr: number | null;
  }[];
  topProjects: { title: string; slug: string; views: number }[];
}

export function AdminOverviewTab() {
  const [range, setRange] = useState<RangeValue>("30d");
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (r: RangeValue) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/overview?range=${r}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load dashboard");
        return;
      }
      setData(json);
    } catch {
      setError("Network error while loading dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(range);
  }, [range, load]);

  if (loading && !data) return <LoadingBlock label="Aggregating live platform metrics..." />;
  if (error && !data) {
    return (
      <div className="glass-panel rounded-2xl p-6 text-sm text-red-300">{error}</div>
    );
  }
  if (!data) return null;

  const { metrics } = data;
  const peakRevenue = Math.max(0, ...data.revenueSeries.map((p) => p.value));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
            Dashboard Overview
          </h2>
          <p className="text-xs text-slate-400">
            Live PostgreSQL aggregates — every figure is computed from real
            platform records.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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

      {/* Primary KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Revenue"
          value={formatCurrencyAlways(metrics.totalRevenueInr)}
          hint={`${metrics.paidOrdersInRange} verified payment${metrics.paidOrdersInRange === 1 ? "" : "s"}`}
          icon={<IndianRupee className="h-4 w-4 text-emerald-400" />}
          accent="text-emerald-300"
        />
        <StatCard
          label="Total Orders"
          value={metrics.totalOrdersInRange.toLocaleString("en-IN")}
          hint={`${metrics.paidOrdersInRange} paid in selected range`}
          icon={<ShoppingBag className="h-4 w-4 text-violet-400" />}
        />
        <StatCard
          label="Total Customers"
          value={metrics.totalCustomers.toLocaleString("en-IN")}
          hint={`+${metrics.newCustomersInRange} new in range`}
          icon={<Users className="h-4 w-4 text-blue-400" />}
        />
        <StatCard
          label="Website Visitors"
          value={metrics.visitorsInRange.toLocaleString("en-IN")}
          hint={`${metrics.pageViewsInRange.toLocaleString("en-IN")} page views in range`}
          icon={<Eye className="h-4 w-4 text-cyan-400" />}
        />
        <StatCard
          label="Total Products"
          value={metrics.totalProducts.toLocaleString("en-IN")}
          hint="Digital marketplace listings"
          icon={<Package className="h-4 w-4 text-cyan-400" />}
        />
        <StatCard
          label="Total Applications"
          value={metrics.totalApplications.toLocaleString("en-IN")}
          hint="Published & drafted projects"
          icon={<Layers className="h-4 w-4 text-indigo-400" />}
        />
        <StatCard
          label="Total Services"
          value={metrics.totalServices.toLocaleString("en-IN")}
          hint="Professional service offerings"
          icon={<Briefcase className="h-4 w-4 text-pink-400" />}
        />
        <StatCard
          label="Pending Inquiries"
          value={metrics.pendingInquiries.toLocaleString("en-IN")}
          hint="Open service & contact leads"
          icon={<Inbox className="h-4 w-4 text-amber-400" />}
          accent="text-amber-300"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="glass-panel rounded-2xl p-5 lg:col-span-7">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
                <TrendingUp className="h-4 w-4 text-emerald-400" />
                Revenue Trend
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Verified paid order value (INR)
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-sm font-bold text-emerald-300">
                {formatINR(peakRevenue)}
              </p>
              <p className="text-[10px] text-slate-500">peak bucket</p>
            </div>
          </div>
          <AreaChart data={data.revenueSeries} color="#10B981" />
        </div>

        <div className="glass-panel rounded-2xl p-5 lg:col-span-5">
          <div className="mb-4">
            <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
              Orders Volume
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-500">
              All orders created in range
            </p>
          </div>
          <BarChart data={data.ordersSeries} color="#8B5CF6" />
        </div>
      </div>

      {/* Recent Orders + Customers */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="glass-panel rounded-2xl p-5 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
              Recent Orders
            </h3>
            <span className="text-[11px] text-slate-500">Latest 6</span>
          </div>
          {data.recentOrders.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No orders yet. Orders will appear here as customers check out.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="pb-2.5 pr-3">Order</th>
                    <th className="pb-2.5 pr-3">Customer</th>
                    <th className="pb-2.5 pr-3">Amount</th>
                    <th className="pb-2.5 pr-3">Status</th>
                    <th className="pb-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {data.recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 pr-3 font-mono font-semibold text-white">
                        {o.orderNumber}
                      </td>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-slate-200">{o.customerName}</p>
                        <p className="text-[10px] text-slate-500">{o.customerEmail}</p>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-violet-300">
                        {formatINR(o.totalInr)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusPill status={o.paymentStatus} />
                      </td>
                      <td className="py-2.5 text-slate-400">
                        {new Date(o.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-5 lg:col-span-4">
          <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
            Recent Customers
          </h3>
          {data.recentCustomers.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No registered customers yet.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.recentCustomers.map((c) => (
                <li key={c.id} className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600/40 to-blue-600/40 text-xs font-bold text-white">
                    {c.fullName.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-white">
                      {c.fullName}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">{c.email}</p>
                  </div>
                  <span className="shrink-0 text-[10px] text-slate-500">
                    {new Date(c.createdAt).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Inquiries + Popular Products + Top Applications */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="glass-panel rounded-2xl p-5 lg:col-span-5">
          <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
            Latest Inquiries
          </h3>
          {data.latestInquiries.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No inquiries received yet.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.latestInquiries.map((inq) => (
                <li
                  key={`${inq.kind}-${inq.id}`}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        {inq.subject}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        {inq.name} · {inq.email}
                      </p>
                    </div>
                    <StatusPill status={inq.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-5 lg:col-span-4">
          <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
            Popular Products
          </h3>
          <div className="mt-4">
            {data.popularProducts.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No digital products yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {data.popularProducts.map((p) => (
                  <li key={p.id} className="flex items-center gap-3">
                    <img
                      src={p.thumbnailUrl}
                      alt={p.title}
                      className="h-10 w-12 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-white">
                        {p.title}
                      </p>
                      <p className="font-mono text-[10px] text-slate-400">
                        {p.salesCount} sold ·{" "}
                        {formatINR(p.discountPriceInr ?? p.priceInr)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 lg:col-span-3">
          <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
            Top Applications
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-500">By real page views</p>
          <div className="mt-4">
            <HBarList
              items={data.topProjects.map((p) => ({
                label: p.title,
                value: p.views,
                sublabel: "views",
              }))}
              color="from-blue-600 to-cyan-400"
            />
          </div>
          <a
            href="/applications"
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-violet-300 hover:text-white"
          >
            View public showcase <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
