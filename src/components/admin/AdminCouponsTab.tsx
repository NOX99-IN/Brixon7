"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Ticket,
  RefreshCw,
  Loader2,
  X,
  CheckCircle2,
  Power,
} from "lucide-react";
import { EmptyState, LoadingBlock, SearchInput, StatusPill } from "./ui";
import { useApp } from "@/components/providers/AppProvider";
import { formatINR } from "@/lib/utils";

interface CouponRow {
  id: string;
  code: string;
  description: string | null;
  discountType: string;
  discountValue: number;
  minOrderInr: number;
  maxDiscountInr: number | null;
  expiresAt: string | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  createdAt: string;
}

interface RedemptionRow {
  id: string;
  couponId: string;
  code: string;
  orderId: string;
  discountInr: number;
  createdAt: string;
}

export function AdminCouponsTab() {
  const { notify } = useApp();
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [redemptions, setRedemptions] = useState<RedemptionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrderInr, setMinOrderInr] = useState("0");
  const [maxDiscountInr, setMaxDiscountInr] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [isActive, setIsActive] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/coupons", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) {
        setCoupons(json.coupons || []);
        setRedemptions(json.redemptions || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return coupons;
    return coupons.filter((c) =>
      `${c.code} ${c.description || ""}`.toLowerCase().includes(q)
    );
  }, [coupons, search]);

  const resetForm = () => {
    setCode("");
    setDescription("");
    setDiscountType("percentage");
    setDiscountValue("10");
    setMinOrderInr("0");
    setMaxDiscountInr("");
    setExpiresAt("");
    setUsageLimit("");
    setIsActive(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          description: description || null,
          discountType,
          discountValue: Number(discountValue || 0),
          minOrderInr: Number(minOrderInr || 0),
          maxDiscountInr: maxDiscountInr.trim() ? Number(maxDiscountInr) : null,
          expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59`).toISOString() : null,
          usageLimit: usageLimit.trim() ? Number(usageLimit) : null,
          isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Could not create coupon", "error");
        return;
      }
      notify(`Coupon ${json.coupon.code} created.`);
      resetForm();
      setShowForm(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c: CouponRow) => {
    const res = await fetch(`/api/admin/coupons/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    if (res.ok) {
      notify(c.isActive ? "Coupon deactivated." : "Coupon activated.");
      await load();
    }
  };

  const deleteCoupon = async (c: CouponRow) => {
    if (!confirm(`Delete coupon ${c.code}? Existing redemptions will remain in order history.`)) {
      return;
    }
    const res = await fetch(`/api/admin/coupons/${c.id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Coupon deleted.");
      await load();
    }
  };

  const redemptionCount = (couponId: string) =>
    redemptions.filter((r) => r.couponId === couponId).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
            Discounts & Coupons
          </h2>
          <p className="text-xs text-slate-400">
            Coupons are validated server-side on every checkout. Usage only
            increments after verified payment or completed free claim.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white"
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? "Close" : "Create Coupon"}
          </button>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-300 hover:text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="glass-panel space-y-4 rounded-2xl p-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Coupon Code *</label>
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="LAUNCH25"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Discount Type *</label>
              <select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as "percentage" | "fixed")
                }
                className="w-full rounded-xl border border-white/10 bg-[#0d0e16] px-3 py-2 text-xs text-white"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (INR)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                {discountType === "percentage" ? "Discount % *" : "Discount INR *"}
              </label>
              <input
                required
                type="number"
                min={1}
                max={discountType === "percentage" ? 100 : undefined}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Min. Order (INR)</label>
              <input
                type="number"
                min={0}
                value={minOrderInr}
                onChange={(e) => setMinOrderInr(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Max Discount (INR, % only)
              </label>
              <input
                type="number"
                min={1}
                value={maxDiscountInr}
                onChange={(e) => setMaxDiscountInr(e.target.value)}
                placeholder="No cap"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Expiry Date</label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Usage Limit</label>
              <input
                type="number"
                min={1}
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
                placeholder="Unlimited"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">
              Description (optional)
            </label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Festive launch offer on all digital products"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Activate immediately
            </label>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Create Coupon
            </button>
          </div>
        </form>
      )}

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search coupons by code or description..."
        className="max-w-md"
      />

      {loading ? (
        <LoadingBlock label="Loading coupons..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-5 w-5" />}
          title="No coupons yet"
          description="Create percentage or fixed-amount discount codes. Customers can apply them securely on the checkout page."
        />
      ) : (
        <div className="glass-panel overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-white/10 bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Min. Order</th>
                  <th className="px-4 py-3">Expiry</th>
                  <th className="px-4 py-3">Usage</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filtered.map((c) => {
                  const expired =
                    c.expiresAt !== null && new Date(c.expiresAt).getTime() < Date.now();
                  const limitReached =
                    c.usageLimit !== null && c.usedCount >= c.usageLimit;
                  return (
                    <tr key={c.id} className="transition hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-white">{c.code}</p>
                        {c.description && (
                          <p className="mt-0.5 max-w-[220px] truncate text-[10px] text-slate-500">
                            {c.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-violet-300">
                        {c.discountType === "percentage"
                          ? `${c.discountValue}%${c.maxDiscountInr ? ` (max ${formatINR(c.maxDiscountInr)})` : ""}`
                          : formatINR(c.discountValue)}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {formatINR(c.minOrderInr)}
                      </td>
                      <td className="px-4 py-3 text-slate-400">
                        {c.expiresAt
                          ? new Date(c.expiresAt).toLocaleDateString()
                          : "No expiry"}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {c.usedCount}
                        {c.usageLimit !== null ? ` / ${c.usageLimit}` : " / ∞"}
                        <span className="ml-1 text-[10px] text-slate-500">
                          ({redemptionCount(c.id)} logged)
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {!c.isActive ? (
                          <StatusPill status="inactive" />
                        ) : expired ? (
                          <StatusPill status="expired" />
                        ) : limitReached ? (
                          <StatusPill status="limit reached" />
                        ) : (
                          <StatusPill status="active" />
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleActive(c)}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-white/10"
                          >
                            {c.isActive ? (
                              <>
                                <Power className="h-3 w-3" /> Deactivate
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-3 w-3 text-emerald-400" /> Activate
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCoupon(c)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1.5 text-[11px] text-red-300 hover:bg-red-500/15"
                          >
                            <Trash2 className="h-3 w-3" /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {redemptions.length > 0 && (
        <div className="glass-panel rounded-2xl p-5">
          <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
            Recent Coupon Redemptions
          </h3>
          <div className="mt-4 space-y-2 text-xs">
            {redemptions.slice(0, 10).map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5"
              >
                <span className="font-mono font-semibold text-white">{r.code}</span>
                <span className="text-slate-400">
                  Discount {formatINR(r.discountInr)}
                </span>
                <span className="text-[11px] text-slate-500">
                  {new Date(r.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
