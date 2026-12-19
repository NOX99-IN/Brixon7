"use client";

import React from "react";
import Link from "next/link";
import { X, Trash2, ShoppingBag, ArrowRight, ShieldCheck } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { formatINR } from "@/lib/utils";

export function CartDrawer() {
  const {
    cartOpen,
    setCartOpen,
    cartItems,
    cartSubtotalInr,
    cartTotalInr,
    removeFromCart,
  } = useApp();

  if (!cartOpen) return null;

  const savings = Math.max(0, cartSubtotalInr - cartTotalInr);

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={() => setCartOpen(false)}
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#090a0f] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-violet-400" />
            <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-white">
              Your Cart ({cartItems.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:text-white"
            aria-label="Close cart"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cartItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
                <ShoppingBag className="h-7 w-7 text-slate-500" />
              </div>
              <p className="mt-4 text-base font-medium text-white">
                Your digital cart is empty
              </p>
              <p className="mt-1 max-w-xs text-sm text-slate-400">
                Explore production-ready Next.js templates, UI kits, and AI
                prompt playbooks.
              </p>
              <Link
                href="/marketplace"
                onClick={() => setCartOpen(false)}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
              >
                Browse Marketplace
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {cartItems.map((item) => (
                <div
                  key={item.productId}
                  className="flex gap-3.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5"
                >
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    className="h-16 w-20 rounded-xl object-cover"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/marketplace/${item.slug}`}
                        onClick={() => setCartOpen(false)}
                        className="line-clamp-2 text-sm font-medium text-white hover:text-violet-300"
                      >
                        {item.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        className="text-slate-500 transition hover:text-red-400"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="font-[family-name:var(--font-jetbrains-mono)] text-sm font-semibold text-violet-300">
                        {formatINR(item.effectivePriceInr)}
                      </span>
                      {item.discountPriceInr !== null &&
                        item.discountPriceInr < item.priceInr && (
                          <span className="font-[family-name:var(--font-jetbrains-mono)] text-xs text-slate-500 line-through">
                            {formatINR(item.priceInr)}
                          </span>
                        )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cartItems.length > 0 && (
          <div className="border-t border-white/10 bg-[#07080d] px-6 py-5">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span className="font-mono">{formatINR(cartSubtotalInr)}</span>
              </div>
              {savings > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discount Savings</span>
                  <span className="font-mono">-{formatINR(savings)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-white/10 pt-2 text-base font-semibold text-white">
                <span>Total</span>
                <span className="font-mono text-violet-300">
                  {formatINR(cartTotalInr)}
                </span>
              </div>
            </div>

            <Link
              href="/checkout"
              onClick={() => setCartOpen(false)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:brightness-110"
            >
              Proceed to Secure Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              UPI, Cards & NetBanking · Backend Verified Downloads
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
