"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  Eye,
  MessageSquare,
  RefreshCw,
  Search,
  Users,
  ShieldCheck,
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
import { formatCurrencyAlways, formatINR } from "@/lib/utils";

interface CustomerRow {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  company: string | null;
  role: string;
  emailVerified: boolean;
  createdAt: string;
  orderCount: number;
  totalSpentInr: number;
  supportThreads: number;
}

interface CustomerDetail {
  customer: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    company: string | null;
    website: string | null;
    bio: string | null;
    role: string;
    emailVerified: boolean;
    createdAt: string;
  };
  orders: {
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    totalInr: number;
    createdAt: string;
    items: { id: string; productTitle: string; quantity: number; totalPriceInr: number }[];
    payment: { method: string | null; razorpayPaymentId: string | null } | null;
  }[];
  purchasedProducts: {
    productId: string | null;
    title: string;
    quantity: number;
    spentInr: number;
    orderId: string;
  }[];
  conversations: {
    id: string;
    subject: string;
    status: string;
    lastMessageAt: string;
    messages: { id: string; senderRole: string; body: string; createdAt: string }[];
  }[];
}

const PAGE_SIZE = 8;

export function AdminCustomersTab() {
  const { notify } = useApp();
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "verified" | "unverified" | "has_orders" | "no_orders" | "admin"
  >("all");
  const [sortKey, setSortKey] = useState<"newest" | "top_spend" | "most_orders">(
    "newest"
  );
  const [page, setPage] = useState(1);

  const [detail, setDetail] = useState<CustomerDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState<"orders" | "products" | "support">(
    "orders"
  );

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/customers", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load customers");
        return;
      }
      setCustomers(json.customers || []);
    } catch {
      setError("Network error while loading customers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = customers.filter((c) => {
      if (statusFilter === "verified" && !c.emailVerified) return false;
      if (statusFilter === "unverified" && c.emailVerified) return false;
      if (statusFilter === "has_orders" && c.orderCount === 0) return false;
      if (statusFilter === "no_orders" && c.orderCount > 0) return false;
      if (statusFilter === "admin" && c.role !== "admin") return false;
      if (!q) return true;
      return [c.fullName, c.email, c.phone || "", c.company || ""]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
    const sorted = [...list];
    if (sortKey === "newest")
      sorted.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    if (sortKey === "top_spend")
      sorted.sort((a, b) => b.totalSpentInr - a.totalSpentInr);
    if (sortKey === "most_orders") sorted.sort((a, b) => b.orderCount - a.orderCount);
    return sorted;
  }, [customers, search, statusFilter, sortKey]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    setDetailTab("orders");
    try {
      const res = await fetch(`/api/admin/customers/${id}`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Failed to load customer profile", "error");
        return;
      }
      setDetail(json);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleExport = () => {
    const rows: (string | number)[][] = [
      [
        "Customer Name",
        "Email",
        "Phone",
        "Company",
        "Account Status",
        "Email Verified",
        "Registration Date",
        "Total Orders",
        "Total Spending (INR)",
        "Support Threads",
      ],
      ...filtered.map((c) => [
        c.fullName,
        c.email,
        c.phone || "",
        c.company || "",
        c.role === "admin" ? "Admin" : "Active Customer",
        c.emailVerified ? "Verified" : "Unverified",
        new Date(c.createdAt).toISOString(),
        c.orderCount,
        c.totalSpentInr,
        c.supportThreads,
      ]),
    ];
    exportCsv(`customers-export-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    notify(`Exported ${filtered.length} customers to CSV.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
            Customers & Clients
          </h2>
          <p className="text-xs text-slate-400">
            {customers.length} registered account{customers.length === 1 ? "" : "s"}.
            Password hashes and authentication secrets are never exposed to the
            admin UI or API.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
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

      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-4 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search customers by name, email, phone or company..."
          className="lg:w-96"
        />
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as typeof statusFilter);
              setPage(1);
            }}
            className="rounded-xl border border-white/10 bg-[#0d0e16] px-3 py-2 text-xs text-white"
            aria-label="Filter customers by status"
          >
            <option value="all">All Accounts</option>
            <option value="verified">Verified Email</option>
            <option value="unverified">Unverified Email</option>
            <option value="has_orders">Has Paid Orders</option>
            <option value="no_orders">No Orders Yet</option>
            <option value="admin">Admin Accounts</option>
          </select>
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as typeof sortKey)}
            className="rounded-xl border border-white/10 bg-[#0d0e16] px-3 py-2 text-xs text-white"
            aria-label="Sort customers"
          >
            <option value="newest">Newest Registered</option>
            <option value="top_spend">Highest Spending</option>
            <option value="most_orders">Most Orders</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-4 text-xs text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingBlock label="Loading customer directory..." />
      ) : customers.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No registered customers yet"
          description="Customer accounts created on the public website will appear here automatically."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="No customers match your filters"
          description="Adjust the search term or switch account status filters."
        />
      ) : (
        <div className="glass-panel overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="border-b border-white/10 bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Registration</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Total Spending</th>
                  <th className="px-4 py-3">Account Status</th>
                  <th className="px-4 py-3">Support</th>
                  <th className="px-4 py-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {paged.map((c) => (
                  <tr key={c.id} className="transition hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600/40 to-blue-600/40 text-xs font-bold text-white">
                          {c.fullName.slice(0, 1).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 truncate font-semibold text-white">
                            {c.fullName}
                            {c.emailVerified && (
                              <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
                            )}
                          </p>
                          <p className="truncate text-[10px] text-slate-500">
                            {c.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-200">
                      {c.orderCount}
                    </td>
                    <td className="px-4 py-3 font-mono text-emerald-300">
                      {formatCurrencyAlways(c.totalSpentInr)}
                    </td>
                    <td className="px-4 py-3">
                      {c.role === "admin" ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/40 bg-violet-600/20 px-2 py-0.5 text-[10px] font-semibold text-violet-200">
                          <ShieldCheck className="h-3 w-3" /> Admin
                        </span>
                      ) : (
                        <StatusPill status="active" />
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-300">
                      {c.supportThreads} thread{c.supportThreads === 1 ? "" : "s"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openDetail(c.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-white/10"
                      >
                        <Eye className="h-3 w-3" /> View
                      </button>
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

      <Modal
        open={Boolean(detail) || detailLoading}
        title={detail ? detail.customer.fullName : "Customer Profile"}
        onClose={() => setDetail(null)}
        wide
      >
        {detailLoading && !detail ? (
          <LoadingBlock label="Loading customer profile..." />
        ) : detail ? (
          <div className="space-y-5 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Profile Information
                </p>
                <div className="mt-2 space-y-1.5 text-slate-300">
                  <p>{detail.customer.email}</p>
                  {detail.customer.phone && <p>{detail.customer.phone}</p>}
                  {detail.customer.company && <p>{detail.customer.company}</p>}
                  {detail.customer.website && (
                    <p className="truncate text-blue-300">{detail.customer.website}</p>
                  )}
                  <p className="text-[11px] text-slate-500">
                    Joined {new Date(detail.customer.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Account Summary
                </p>
                <div className="mt-2 space-y-1.5 text-slate-300">
                  <p>
                    Email:{" "}
                    {detail.customer.emailVerified ? "Verified" : "Unverified"}
                  </p>
                  <p>Orders: {detail.orders.length}</p>
                  <p>
                    Purchased products: {detail.purchasedProducts.length}
                  </p>
                  <p>Support conversations: {detail.conversations.length}</p>
                </div>
              </div>
            </div>

            <div>
              <div className="mb-3 flex flex-wrap gap-2">
                {(
                  [
                    ["orders", `Order History (${detail.orders.length})`],
                    ["products", `Purchased Products (${detail.purchasedProducts.length})`],
                    ["support", `Support Conversations (${detail.conversations.length})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDetailTab(key)}
                    className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${
                      detailTab === key
                        ? "bg-violet-600 text-white"
                        : "border border-white/10 bg-white/[0.03] text-slate-300"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {detailTab === "orders" && (
                <div className="space-y-2">
                  {detail.orders.length === 0 ? (
                    <p className="rounded-xl border border-white/[0.08] p-5 text-center text-slate-500">
                      This customer has not placed any orders yet.
                    </p>
                  ) : (
                    detail.orders.map((o) => (
                      <div
                        key={o.id}
                        className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-white">
                            {o.orderNumber}
                          </span>
                          <div className="flex items-center gap-2">
                            <StatusPill status={o.paymentStatus} />
                            <span className="font-mono text-violet-300">
                              {formatINR(o.totalInr)}
                            </span>
                          </div>
                        </div>
                        <p className="mt-1.5 text-slate-400">
                          {o.items.map((i) => `${i.productTitle} × ${i.quantity}`).join(", ")}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-500">
                          {new Date(o.createdAt).toLocaleString()} ·{" "}
                          {o.payment?.method || "—"}
                          {o.payment?.razorpayPaymentId
                            ? ` · ${o.payment.razorpayPaymentId}`
                            : ""}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {detailTab === "products" && (
                <div className="space-y-2">
                  {detail.purchasedProducts.length === 0 ? (
                    <p className="rounded-xl border border-white/[0.08] p-5 text-center text-slate-500">
                      No verified product purchases yet.
                    </p>
                  ) : (
                    detail.purchasedProducts.map((p, i) => (
                      <div
                        key={`${p.productId || p.title}-${i}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5"
                      >
                        <span className="text-slate-200">
                          {p.title} <span className="text-slate-500">× {p.quantity}</span>
                        </span>
                        <span className="font-mono text-emerald-300">
                          {formatINR(p.spentInr)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {detailTab === "support" && (
                <div className="space-y-2">
                  {detail.conversations.length === 0 ? (
                    <p className="rounded-xl border border-white/[0.08] p-5 text-center text-slate-500">
                      No support conversations from this customer.
                    </p>
                  ) : (
                    detail.conversations.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 font-semibold text-white">
                            <MessageSquare className="h-3.5 w-3.5 text-violet-400" />
                            {c.subject}
                          </span>
                          <StatusPill status={c.status} />
                        </div>
                        <div className="mt-2.5 space-y-2">
                          {c.messages.slice(-5).map((m) => (
                            <p
                              key={m.id}
                              className={`rounded-lg px-2.5 py-1.5 text-[11px] ${
                                m.senderRole === "admin"
                                  ? "bg-violet-600/15 text-violet-100"
                                  : "bg-white/[0.04] text-slate-300"
                              }`}
                            >
                              <span className="font-semibold">
                                {m.senderRole === "admin" ? "Admin" : "Customer"}:
                              </span>{" "}
                              {m.body}
                            </p>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
