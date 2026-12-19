"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  RefreshCw,
  RotateCcw,
  Download,
  Eye,
  ShieldAlert,
  Lock,
  ShoppingBag,
} from "lucide-react";
import {
  EmptyState,
  LoadingBlock,
  Modal,
  Pagination,
  SearchInput,
  StatusPill,
  exportCsv,
} from "./ui";
import { useApp } from "@/components/providers/AppProvider";
import { formatINR } from "@/lib/utils";

interface AdminOrder {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  notes: string | null;
  status: string;
  paymentStatus: string;
  subtotalInr: number;
  discountInr: number;
  couponCode: string | null;
  totalInr: number;
  razorpayOrderId: string | null;
  paidAt: string | null;
  createdAt: string;
  items: {
    id: string;
    productTitle: string;
    unitPriceInr: number;
    quantity: number;
    totalPriceInr: number;
  }[];
  payment: {
    id: string;
    provider: string;
    method: string | null;
    razorpayPaymentId: string | null;
    status: string;
    failureReason: string | null;
    refundId: string | null;
    refundedAt: string | null;
    verifiedAt: string | null;
    amountInr: number;
  } | null;
}

type StatusFilter = "all" | "paid" | "pending" | "failed" | "refunded";
type DateFilter = "all" | "today" | "7d" | "30d" | "year";
type SortKey = "newest" | "oldest" | "amount_desc" | "amount_asc";

const PAGE_SIZE = 8;

function withinDate(iso: string, filter: DateFilter): boolean {
  if (filter === "all") return true;
  const d = new Date(iso);
  const now = new Date();
  if (filter === "today") {
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  }
  if (filter === "year") return d.getFullYear() === now.getFullYear();
  const days = filter === "7d" ? 7 : 30;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));
  return d >= start;
}

export function AdminOrdersTab() {
  const { notify } = useApp();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [rzpConfigured, setRzpConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("newest");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const [refundingId, setRefundingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load orders");
        return;
      }
      setOrders(json.orders || []);
      setRzpConfigured(Boolean(json.razorpayConfigured));
    } catch {
      setError("Network error while loading orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = orders.filter((o) => {
      if (statusFilter !== "all" && o.paymentStatus !== statusFilter) return false;
      if (!withinDate(o.createdAt, dateFilter)) return false;
      if (!q) return true;
      const hay = [
        o.orderNumber,
        o.customerName,
        o.customerEmail,
        o.couponCode || "",
        o.razorpayOrderId || "",
        o.payment?.razorpayPaymentId || "",
        o.razorpayOrderId || "",
        ...o.items.map((i) => i.productTitle),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    const sorted = [...list];
    if (sortKey === "newest")
      sorted.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    if (sortKey === "oldest")
      sorted.sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    if (sortKey === "amount_desc") sorted.sort((a, b) => b.totalInr - a.totalInr);
    if (sortKey === "amount_asc") sorted.sort((a, b) => a.totalInr - b.totalInr);
    return sorted;
  }, [orders, search, statusFilter, dateFilter, sortKey]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleExport = () => {
    const rows: (string | number)[][] = [
      [
        "Order ID",
        "Customer Name",
        "Customer Email",
        "Products",
        "Amount (INR)",
        "Discount (INR)",
        "Coupon",
        "Payment Method",
        "Payment Status",
        "Order Status",
        "Razorpay Order ID",
        "Razorpay Payment ID",
        "Order Date",
      ],
      ...filtered.map((o) => [
        o.orderNumber,
        o.customerName,
        o.customerEmail,
        o.items.map((i) => `${i.productTitle} x${i.quantity}`).join(" | "),
        o.totalInr,
        o.discountInr,
        o.couponCode || "",
        o.payment?.method || o.payment?.provider || "",
        o.paymentStatus,
        o.status,
        o.razorpayOrderId || "",
        o.payment?.razorpayPaymentId || "",
        new Date(o.createdAt).toISOString(),
      ]),
    ];
    exportCsv(`orders-export-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    notify(`Exported ${filtered.length} orders to CSV.`);
  };

  const handleRefund = async (order: AdminOrder) => {
    if (
      !confirm(
        `Process a full refund of ${formatINR(order.totalInr)} for order ${order.orderNumber}?\n\nThis calls the configured payment provider and immediately revokes the customer's digital download access.`
      )
    ) {
      return;
    }
    setRefundingId(order.id);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          action: "refund",
          reason: "Admin initiated refund",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Refund failed", "error");
        return;
      }
      notify(json.message || "Refund processed.");
      setSelected(null);
      await load();
    } finally {
      setRefundingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
            Orders & Payments
          </h2>
          <p className="text-xs text-slate-400">
            Verified transaction ledger. Payment status can only change through
            provider-verified callbacks, webhooks or refunds — never by manual
            override.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-300 hover:text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {!rzpConfigured && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p>
            Razorpay API keys are not configured yet (`RAZORPAY_KEY_ID`,
            `RAZORPAY_KEY_SECRET`). Live paid refunds require active provider
            credentials; unpaid orders cannot be force-marked as paid.
          </p>
        </div>
      )}

      {/* Filters */}
      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search order ID, customer, product, coupon, transaction ID..."
          className="lg:w-96"
        />
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as StatusFilter);
              setPage(1);
            }}
            className="rounded-xl border border-white/10 bg-[#0d0e16] px-3 py-2 text-xs text-white"
            aria-label="Filter by payment status"
          >
            <option value="all">All Payment Status</option>
            <option value="paid">Successful</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
          <select
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value as DateFilter);
              setPage(1);
            }}
            className="rounded-xl border border-white/10 bg-[#0d0e16] px-3 py-2 text-xs text-white"
            aria-label="Filter by date"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="year">This Year</option>
          </select>
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            className="rounded-xl border border-white/10 bg-[#0d0e16] px-3 py-2 text-xs text-white"
            aria-label="Sort orders"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="amount_desc">Amount: High to Low</option>
            <option value="amount_asc">Amount: Low to High</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-4 text-xs text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingBlock label="Loading orders..." />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title="No orders yet"
          description="Orders appear here as soon as a customer completes checkout. Payment status is derived from verified Razorpay callbacks."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No orders match your filters"
          description="Try clearing the search query or switching payment status / date filters."
        />
      ) : (
        <div className="glass-panel overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead className="border-b border-white/10 bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Product(s)</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {paged.map((o) => (
                  <tr key={o.id} className="transition hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-mono font-semibold text-white">
                      {o.orderNumber}
                      {o.couponCode && (
                        <span className="ml-2 rounded bg-violet-600/20 px-1.5 py-0.5 font-sans text-[10px] text-violet-200">
                          {o.couponCode}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-200">{o.customerName}</p>
                      <p className="text-[10px] text-slate-500">{o.customerEmail}</p>
                    </td>
                    <td className="max-w-[220px] px-4 py-3">
                      <p className="truncate text-slate-300">
                        {o.items.map((i) => i.productTitle).join(", ") || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-violet-300">
                      {formatINR(o.totalInr)}
                    </td>
                    <td className="px-4 py-3 uppercase text-slate-400">
                      {o.payment?.method || o.payment?.provider || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status={o.paymentStatus} />
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {new Date(o.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelected(o)}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-white/10"
                        >
                          <Eye className="h-3 w-3" /> View
                        </button>
                        {o.paymentStatus === "paid" && (
                          <button
                            type="button"
                            disabled={refundingId === o.id}
                            onClick={() => handleRefund(o)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-500/35 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-medium text-red-200 hover:bg-red-500/20 disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            {refundingId === o.id ? "..." : "Refund"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-white/10 px-4 py-3">
            <Pagination
              page={safePage}
              pageCount={pageCount}
              total={filtered.length}
              onChange={setPage}
            />
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      <Modal
        open={Boolean(selected)}
        title={selected ? `Order ${selected.orderNumber}` : "Order"}
        onClose={() => setSelected(null)}
        wide
        footer={
          selected && selected.paymentStatus === "paid" ? (
            <button
              type="button"
              disabled={refundingId === selected.id}
              onClick={() => handleRefund(selected)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/20 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {refundingId === selected.id ? "Processing refund..." : "Process Refund"}
            </button>
          ) : null
        }
      >
        {selected && (
          <div className="space-y-5 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Customer
                </p>
                <p className="mt-1.5 font-semibold text-white">
                  {selected.customerName}
                </p>
                <p className="text-slate-400">{selected.customerEmail}</p>
                {selected.customerPhone && (
                  <p className="text-slate-400">{selected.customerPhone}</p>
                )}
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Order Summary
                </p>
                <div className="mt-1.5 space-y-1 text-slate-300">
                  <p className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-mono">{formatINR(selected.subtotalInr)}</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Discount{selected.couponCode ? ` (${selected.couponCode})` : ""}</span>
                    <span className="font-mono">-{formatINR(selected.discountInr)}</span>
                  </p>
                  <p className="flex justify-between border-t border-white/10 pt-1 font-semibold text-white">
                    <span>Total</span>
                    <span className="font-mono text-violet-300">
                      {formatINR(selected.totalInr)}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Purchased Products
              </p>
              <div className="space-y-2">
                {selected.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5"
                  >
                    <span className="text-slate-200">
                      {item.productTitle} × {item.quantity}
                    </span>
                    <span className="font-mono text-slate-300">
                      {formatINR(item.totalPriceInr)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Payment Record & Transaction Verification
              </p>
              <div className="grid gap-2 rounded-xl border border-white/[0.08] bg-black/30 p-4 font-mono text-[11px] text-slate-300 sm:grid-cols-2">
                <p>Provider: {selected.payment?.provider || "razorpay"}</p>
                <p>Method: {selected.payment?.method || "—"}</p>
                <p>Payment status: {selected.payment?.status || "—"}</p>
                <p>Order status: {selected.status}</p>
                <p className="sm:col-span-2 break-all">
                  Razorpay Order ID: {selected.razorpayOrderId || "—"}
                </p>
                <p className="sm:col-span-2 break-all">
                  Razorpay Payment ID: {selected.payment?.razorpayPaymentId || "—"}
                </p>
                <p>
                  Verified at:{" "}
                  {selected.payment?.verifiedAt
                    ? new Date(selected.payment.verifiedAt).toLocaleString()
                    : "—"}
                </p>
                <p>
                  Paid at:{" "}
                  {selected.paidAt
                    ? new Date(selected.paidAt).toLocaleString()
                    : "—"}
                </p>
                {selected.payment?.refundId && (
                  <p className="sm:col-span-2 text-blue-300">
                    Refund ID: {selected.payment.refundId}
                  </p>
                )}
                {selected.payment?.failureReason && (
                  <p className="sm:col-span-2 text-red-300">
                    Failure reason: {selected.payment.failureReason}
                  </p>
                )}
              </div>
              <p className="mt-2.5 flex items-start gap-1.5 text-[11px] text-slate-500">
                <Lock className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                Paid status can only be granted by backend HMAC-SHA256 signature
                verification or a signed Razorpay webhook. Administrators cannot
                manually mark unverified payments as successful.
              </p>
            </div>

            {selected.notes && (
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Customer Notes
                </p>
                <p className="mt-1.5 text-slate-300">{selected.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
