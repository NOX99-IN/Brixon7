"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Download,
  CreditCard,
  Smartphone,
  Landmark,
  Trash2,
} from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { useApp } from "@/components/providers/AppProvider";
import { formatINR } from "@/lib/utils";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (res: unknown) => void) => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const {
    user,
    authLoading,
    cartItems,
    cartSubtotalInr,
    cartTotalInr,
    removeFromCart,
    refreshCart,
    notify,
    siteConfig,
  } = useApp();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [processing, setProcessing] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountInr: number;
  } | null>(null);
  const [completedOrder, setCompletedOrder] = useState<{
    orderNumber: string;
    message: string;
  } | null>(null);
  const [pendingConfigOrder, setPendingConfigOrder] = useState<{
    orderNumber: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.fullName);
      setCustomerPhone((prev) => prev || user.phone || "");
    }
  }, [user]);

  const savings = Math.max(0, cartSubtotalInr - cartTotalInr);
  const payableTotalInr = Math.max(
    0,
    cartTotalInr - (appliedCoupon?.discountInr ?? 0)
  );

  const applyCoupon = async () => {
    setApplyingCoupon(true);
    setCouponError("");
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponInput.trim(), amountInr: cartTotalInr }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setAppliedCoupon(null);
        setCouponError(data.error || "Invalid coupon code.");
        return;
      }
      setAppliedCoupon({ code: data.code, discountInr: data.discountInr });
      notify(`Coupon ${data.code} applied — you save ${formatINR(data.discountInr)}.`);
    } catch {
      setCouponError("Could not validate coupon right now.");
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      notify("Please sign in to proceed with checkout.", "error");
      return;
    }
    if (cartItems.length === 0) {
      notify("Your cart is empty.", "error");
      return;
    }

    setProcessing(true);
    setPendingConfigOrder(null);
    try {
      const res = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productIds: cartItems.map((c) => c.productId),
          customerName,
          customerPhone,
          notes,
          couponCode: appliedCoupon?.code || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Failed to initialize checkout", "error");
        setProcessing(false);
        return;
      }

      // Case 1: Free ₹0 digital asset completed & verified server-side
      if (data.mode === "free_completed") {
        await refreshCart();
        setCompletedOrder({
          orderNumber: data.orderNumber,
          message: data.message,
        });
        notify("Order confirmed! Digital downloads unlocked.");
        setProcessing(false);
        return;
      }

      // Case 2: Razorpay credentials not yet provided — never fake payment success!
      if (data.mode === "razorpay_unconfigured") {
        setPendingConfigOrder({
          orderNumber: data.orderNumber,
          message: data.message,
        });
        setProcessing(false);
        return;
      }

      // Case 3: Live / Test Razorpay Checkout Modal
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        notify(
          "Could not load Razorpay Checkout SDK. Check your internet connection.",
          "error"
        );
        setProcessing(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: data.razorpayKeyId,
        amount: data.amountPaise,
        currency: data.currency,
        name: siteConfig.brand.name,
        description: `Order ${data.orderNumber}`,
        order_id: data.razorpayOrderId,
        prefill: data.customer,
        theme: { color: "#7C3AED" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          // Always verify signature on the backend before unlocking downloads
          const verifyRes = await fetch("/api/checkout/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: data.orderId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            notify(
              verifyData.error || "Backend payment signature verification failed.",
              "error"
            );
            setProcessing(false);
            return;
          }
          await refreshCart();
          setCompletedOrder({
            orderNumber: verifyData.orderNumber,
            message: verifyData.message,
          });
          notify("Payment verified! Downloads unlocked.");
          setProcessing(false);
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            notify("Payment window closed. Order remains pending.", "error");
          },
        },
      });

      rzp.on("payment.failed", () => {
        setProcessing(false);
        notify("Payment failed. Please retry with another method.", "error");
      });

      rzp.open();
    } catch {
      notify("Checkout error occurred. Please retry.", "error");
      setProcessing(false);
    }
  };

  return (
    <PublicShell>
      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-semibold uppercase tracking-widest text-violet-400">
            Secure E-Commerce Checkout
          </span>
          <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-bold text-white sm:text-4xl">
            Complete Your Order
          </h1>

          {/* Order Confirmation Screen */}
          {completedOrder ? (
            <div className="glass-panel mt-10 rounded-3xl border border-emerald-500/30 p-8 text-center sm:p-12">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h2 className="mt-5 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
                Order Confirmed — {completedOrder.orderNumber}
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm text-slate-300">
                {completedOrder.message}
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <Link
                  href="/dashboard?tab=downloads"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25"
                >
                  <Download className="h-4 w-4" />
                  Open Download Library
                </Link>
                <Link
                  href="/dashboard?tab=orders"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-white"
                >
                  View Order History
                </Link>
              </div>
            </div>
          ) : authLoading ? (
            <div className="mt-16 flex justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-violet-400" />
            </div>
          ) : !user ? (
            <div className="glass-panel mt-10 rounded-3xl p-8 text-center sm:p-12">
              <Lock className="mx-auto h-10 w-10 text-violet-400" />
              <h2 className="mt-4 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
                Sign in to complete checkout
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
                Your purchased digital products, order receipts, and secure
                time-limited download links are tied to your Brixon7 customer
                account.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href="/auth/login?next=/checkout"
                  className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white"
                >
                  Sign In
                </Link>
                <Link
                  href="/auth/register?next=/checkout"
                  className="rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-white"
                >
                  Create Customer Account
                </Link>
              </div>
            </div>
          ) : cartItems.length === 0 ? (
            <div className="glass-panel mt-10 rounded-3xl p-10 text-center">
              <p className="text-base font-medium text-white">
                Your cart is currently empty.
              </p>
              <Link
                href="/marketplace"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
              >
                Explore Digital Marketplace
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="mt-10 grid gap-8 lg:grid-cols-12">
              {/* Billing & Razorpay Form */}
              <form
                onSubmit={handleCheckout}
                className="glass-panel space-y-5 rounded-3xl p-6 sm:p-8 lg:col-span-7"
              >
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-white">
                  Customer Billing Details
                </h2>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Full Name
                    </label>
                    <input
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Account Email
                    </label>
                    <input
                      disabled
                      value={user.email}
                      className="w-full rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-sm text-slate-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Phone / WhatsApp (for Razorpay UPI & order receipt)
                  </label>
                  <input
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Order Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Company GST name or special delivery note..."
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                  />
                </div>

                {/* Supported Indian Payment Methods */}
                <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                  <p className="text-xs font-semibold text-slate-200">
                    Razorpay Verified Payment Methods (India)
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px] text-slate-400">
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                      <Smartphone className="mx-auto mb-1 h-4 w-4 text-violet-400" />
                      UPI / QR
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                      <CreditCard className="mx-auto mb-1 h-4 w-4 text-blue-400" />
                      Debit & Credit
                    </div>
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                      <Landmark className="mx-auto mb-1 h-4 w-4 text-emerald-400" />
                      Net Banking
                    </div>
                  </div>
                </div>

                {pendingConfigOrder && (
                  <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      <div>
                        <p className="font-semibold text-amber-100">
                          Order {pendingConfigOrder.orderNumber} Saved (Pending Payment)
                        </p>
                        <p className="mt-1 leading-relaxed text-amber-200/90">
                          {pendingConfigOrder.message}
                        </p>
                        <p className="mt-2 font-mono text-[11px] text-amber-300">
                          Required Env Vars: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET,
                          RAZORPAY_WEBHOOK_SECRET
                        </p>
                        <p className="mt-2 text-slate-300">
                          Note: Downloads remain strictly locked until real Razorpay
                          HMAC signature verification passes. To test instant
                          signed downloads right now, try claiming the free ₹0
                          SaaS Launch Playbook in the Marketplace!
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={processing}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-3.5 text-sm font-semibold text-white shadow-xl shadow-violet-600/25 transition hover:brightness-110 disabled:opacity-60"
                >
                  {processing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Initializing Secure Payment...
                    </>
                  ) : cartTotalInr === 0 ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Confirm Free Order & Unlock Download
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      Pay {formatINR(payableTotalInr)} Securely via Razorpay
                    </>
                  )}
                </button>
              </form>

              {/* Order Summary */}
              <div className="lg:col-span-5">
                <div className="glass-panel rounded-3xl p-6">
                  <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-white">
                    Order Summary
                  </h2>

                  <div className="mt-5 space-y-3">
                    {cartItems.map((item) => (
                      <div
                        key={item.productId}
                        className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3"
                      >
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          className="h-12 w-14 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-white">
                            {item.title}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-violet-300">
                            {formatINR(item.effectivePriceInr)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId)}
                          className="text-slate-500 hover:text-red-400"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.02] p-3.5">
                    <p className="text-xs font-semibold text-slate-200">
                      Have a coupon code?
                    </p>
                    {appliedCoupon ? (
                      <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs">
                        <span className="font-mono font-semibold text-emerald-300">
                          {appliedCoupon.code}
                        </span>
                        <span className="text-emerald-200">
                          -{formatINR(appliedCoupon.discountInr)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCoupon(null);
                            setCouponInput("");
                          }}
                          className="text-slate-400 hover:text-white"
                          aria-label="Remove coupon"
                        >
                          ×
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="mt-2 flex gap-2">
                          <input
                            value={couponInput}
                            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                            placeholder="e.g. LAUNCH25"
                            className="flex-1 rounded-xl border border-white/10 bg-[#0d0e16] px-3 py-2 font-mono text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={applyCoupon}
                            disabled={applyingCoupon || !couponInput.trim()}
                            className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
                          >
                            {applyingCoupon ? "Checking..." : "Apply"}
                          </button>
                        </div>
                        {couponError && (
                          <p className="mt-2 text-[11px] text-red-300">{couponError}</p>
                        )}
                      </>
                    )}
                  </div>

                  <div className="mt-6 space-y-2 border-t border-white/10 pt-4 text-sm">
                    <div className="flex justify-between text-slate-400">
                      <span>Subtotal</span>
                      <span className="font-mono">{formatINR(cartSubtotalInr)}</span>
                    </div>
                    {savings > 0 && (
                      <div className="flex justify-between text-emerald-400">
                        <span>Product Discount</span>
                        <span className="font-mono">-{formatINR(savings)}</span>
                      </div>
                    )}
                    {appliedCoupon && (
                      <div className="flex justify-between text-emerald-400">
                        <span>Coupon ({appliedCoupon.code})</span>
                        <span className="font-mono">
                          -{formatINR(appliedCoupon.discountInr)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-white/10 pt-3 text-base font-bold text-white">
                      <span>Total Payable</span>
                      <span className="font-mono text-violet-300">
                        {formatINR(payableTotalInr)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-3.5 text-xs text-slate-400">
                    <p className="flex items-center gap-2 font-medium text-slate-200">
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      Server-Verified Digital Delivery
                    </p>
                    <p className="mt-1 leading-relaxed">
                      Every payment signature is verified cryptographically on
                      the backend via Razorpay HMAC-SHA256 before unlocking your
                      private download links.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </PublicShell>
  );
}
