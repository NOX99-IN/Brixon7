"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingBag, ArrowUpRight, Zap, Check } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { formatINR } from "@/lib/utils";

export interface ProductCardData {
  id: string;
  title: string;
  slug: string;
  thumbnailUrl: string;
  shortDescription: string;
  priceInr: number;
  discountPriceInr: number | null;
  category?: { name: string; slug: string } | null;
  isFeatured?: boolean;
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const router = useRouter();
  const { addToCart, cartItems } = useApp();

  const hasDiscount =
    product.discountPriceInr !== null &&
    product.discountPriceInr < product.priceInr;
  const effectivePrice = hasDiscount
    ? product.discountPriceInr!
    : product.priceInr;
  const discountPct =
    hasDiscount && product.priceInr > 0
      ? Math.round(((product.priceInr - effectivePrice) / product.priceInr) * 100)
      : 0;
  const inCart = cartItems.some((c) => c.productId === product.id);

  const handleBuyNow = async () => {
    if (!inCart) {
      await addToCart({
        id: product.id,
        title: product.title,
        slug: product.slug,
        thumbnailUrl: product.thumbnailUrl,
        priceInr: product.priceInr,
        discountPriceInr: product.discountPriceInr,
      });
    }
    router.push("/checkout");
  };

  return (
    <article className="glass-panel glass-panel-hover group flex flex-col overflow-hidden rounded-2xl">
      <Link
        href={`/marketplace/${product.slug}`}
        className="relative aspect-[16/10] w-full overflow-hidden bg-[#0c0d14]"
      >
        <img
          src={product.thumbnailUrl}
          alt={product.title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090a10] via-transparent to-transparent opacity-80" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.category && (
            <span className="rounded-full border border-white/15 bg-black/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-200 backdrop-blur-md">
              {product.category.name}
            </span>
          )}
          {effectivePrice === 0 ? (
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 backdrop-blur-md">
              Free Starter
            </span>
          ) : discountPct > 0 ? (
            <span className="rounded-full border border-violet-500/40 bg-violet-600/30 px-2.5 py-0.5 text-[11px] font-semibold text-violet-200 backdrop-blur-md">
              -{discountPct}% OFF
            </span>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <Link
          href={`/marketplace/${product.slug}`}
          className="group/title flex items-start justify-between gap-2"
        >
          <h3 className="font-[family-name:var(--font-space-grotesk)] text-base font-semibold leading-snug text-white transition group-hover/title:text-violet-300">
            {product.title}
          </h3>
          <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 transition group-hover/title:text-violet-400" />
        </Link>

        <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-400">
          {product.shortDescription}
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4">
          <div className="flex items-baseline gap-2">
            <span className="font-[family-name:var(--font-jetbrains-mono)] text-lg font-bold text-white">
              {formatINR(effectivePrice)}
            </span>
            {hasDiscount && (
              <span className="font-[family-name:var(--font-jetbrains-mono)] text-xs text-slate-500 line-through">
                {formatINR(product.priceInr)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                addToCart({
                  id: product.id,
                  title: product.title,
                  slug: product.slug,
                  thumbnailUrl: product.thumbnailUrl,
                  priceInr: product.priceInr,
                  discountPriceInr: product.discountPriceInr,
                })
              }
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-slate-200 transition hover:border-violet-500/50 hover:bg-violet-600/20 hover:text-white"
              title={inCart ? "In cart" : "Add to cart"}
              aria-label="Add to cart"
            >
              {inCart ? (
                <Check className="h-4 w-4 text-emerald-400" />
              ) : (
                <ShoppingBag className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-3.5 text-xs font-semibold text-white shadow-md shadow-violet-600/20 transition hover:brightness-110"
            >
              <Zap className="h-3.5 w-3.5" />
              {effectivePrice === 0 ? "Claim Free" : "Buy Now"}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
