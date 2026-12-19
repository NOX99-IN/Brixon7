"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShoppingBag,
  Zap,
  CheckCircle2,
  ShieldCheck,
  ExternalLink,
  FileDown,
  Lock,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { formatBytes, formatINR } from "@/lib/utils";

interface ProductDetailProps {
  product: {
    id: string;
    title: string;
    slug: string;
    thumbnailUrl: string;
    galleryImages: string[];
    shortDescription: string;
    description: string;
    features: string[];
    priceInr: number;
    discountPriceInr: number | null;
    previewUrl: string | null;
    category: { name: string; slug: string } | null;
  };
  files: { fileName: string; fileSizeBytes: number; version: string }[];
}

export function ProductDetailClient({ product, files }: ProductDetailProps) {
  const router = useRouter();
  const { addToCart, cartItems } = useApp();
  const allImages = Array.from(
    new Set([product.thumbnailUrl, ...(product.galleryImages || [])].filter(Boolean))
  );
  const [activeImage, setActiveImage] = useState(allImages[0] || product.thumbnailUrl);

  const hasDiscount =
    product.discountPriceInr !== null && product.discountPriceInr < product.priceInr;
  const effectivePrice = hasDiscount ? product.discountPriceInr! : product.priceInr;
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
    <div className="grid gap-10 lg:grid-cols-12">
      {/* Gallery Column */}
      <div className="lg:col-span-7">
        <div className="glass-panel overflow-hidden rounded-3xl p-2.5">
          <img
            src={activeImage}
            alt={product.title}
            className="aspect-[16/10] w-full rounded-2xl object-cover"
          />
        </div>

        {allImages.length > 1 && (
          <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
            {allImages.map((img) => (
              <button
                key={img}
                type="button"
                onClick={() => setActiveImage(img)}
                className={`h-20 w-28 shrink-0 overflow-hidden rounded-xl border transition ${
                  activeImage === img
                    ? "border-violet-500 ring-2 ring-violet-500/40"
                    : "border-white/10 opacity-70 hover:opacity-100"
                }`}
              >
                <img src={img} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="mt-10">
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
            About This Digital Product
          </h2>
          <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-300 sm:text-base">
            {product.description}
          </p>

          {product.features.length > 0 && (
            <div className="mt-8">
              <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-white">
                What&apos;s Included
              </h3>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {product.features.map((feat) => (
                  <li
                    key={feat}
                    className="glass-panel flex items-start gap-2.5 rounded-xl p-3.5 text-sm text-slate-200"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Purchase Box Column */}
      <div className="lg:col-span-5">
        <div className="glass-panel sticky top-24 rounded-3xl p-7">
          {product.category && (
            <span className="inline-block rounded-full border border-violet-500/35 bg-violet-600/15 px-3 py-1 text-xs font-semibold text-violet-200">
              {product.category.name}
            </span>
          )}

          <h1 className="mt-4 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white sm:text-3xl">
            {product.title}
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            {product.shortDescription}
          </p>

          <div className="mt-6 flex items-baseline gap-3 border-y border-white/10 py-5">
            <span className="font-mono text-3xl font-bold text-white">
              {formatINR(effectivePrice)}
            </span>
            {hasDiscount && (
              <>
                <span className="font-mono text-base text-slate-500 line-through">
                  {formatINR(product.priceInr)}
                </span>
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                  Save {formatINR(product.priceInr - effectivePrice)}
                </span>
              </>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleBuyNow}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-3.5 text-sm font-semibold text-white shadow-xl shadow-violet-600/25 transition hover:brightness-110"
            >
              <Zap className="h-4 w-4" />
              {effectivePrice === 0 ? "Claim Free & Download Now" : "Buy Now with Razorpay"}
            </button>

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
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] py-3 text-sm font-semibold text-white transition hover:border-violet-500/40 hover:bg-white/[0.08]"
            >
              <ShoppingBag className="h-4 w-4" />
              {inCart ? "Already in Cart — Open Cart" : "Add to Cart"}
            </button>

            {product.previewUrl && (
              <Link
                href={product.previewUrl}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-2.5 text-xs font-medium text-slate-300 transition hover:text-white"
              >
                Live Product Preview
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {/* Secure File Info */}
          <div className="mt-6 rounded-2xl border border-white/10 bg-black/30 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <FileDown className="h-4 w-4 text-blue-400" />
              Digital Download Package
            </div>
            {files.length > 0 ? (
              <ul className="mt-2.5 space-y-1.5 text-xs text-slate-400">
                {files.map((f, idx) => (
                  <li key={idx} className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-slate-300">
                      {f.fileName}
                    </span>
                    <span className="shrink-0 text-[11px] text-slate-500">
                      v{f.version} · {formatBytes(f.fileSizeBytes)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5 text-xs text-slate-400">
                Instant digital delivery unlocked upon payment verification.
              </p>
            )}
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-emerald-400/90">
              <Lock className="h-3.5 w-3.5" />
              Protected by time-limited signed download links after payment verification.
            </p>
          </div>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-violet-400" />
            Supports UPI, Debit/Credit Cards & NetBanking via Razorpay
          </p>
        </div>
      </div>
    </div>
  );
}
