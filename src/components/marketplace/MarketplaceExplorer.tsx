"use client";

import React, { useMemo, useState } from "react";
import { Search, Package } from "lucide-react";
import { ProductCard, type ProductCardData } from "./ProductCard";

interface Category {
  id: string;
  name: string;
  slug: string;
}

export function MarketplaceExplorer({
  initialProducts,
  categories,
}: {
  initialProducts: ProductCardData[];
  categories: Category[];
}) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc">("featured");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = initialProducts.filter((p) => {
      if (selectedCategory !== "all" && p.category?.slug !== selectedCategory) {
        return false;
      }
      if (q) {
        const hay = `${p.title} ${p.shortDescription} ${p.category?.name || ""}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });

    if (sortBy === "price_asc") {
      return [...list].sort(
        (a, b) =>
          (a.discountPriceInr ?? a.priceInr) - (b.discountPriceInr ?? b.priceInr)
      );
    }
    if (sortBy === "price_desc") {
      return [...list].sort(
        (a, b) =>
          (b.discountPriceInr ?? b.priceInr) - (a.discountPriceInr ?? a.priceInr)
      );
    }
    return list;
  }, [initialProducts, query, selectedCategory, sortBy]);

  return (
    <div>
      <div className="glass-panel rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search templates, UI kits, e-books, AI prompts..."
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "featured" | "price_asc" | "price_desc")
              }
              className="rounded-xl border border-white/10 bg-[#0d0e16] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
            >
              <option value="featured">Featured First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* All 8 Digital Product Categories */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.08] pt-4">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              selectedCategory === "all"
                ? "bg-white text-black"
                : "border border-white/10 bg-white/[0.03] text-slate-300 hover:border-violet-500/40"
            }`}
          >
            All Products ({initialProducts.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                selectedCategory === cat.slug
                  ? "bg-white text-black"
                  : "border border-white/10 bg-white/[0.03] text-slate-300 hover:border-violet-500/40"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel mt-10 flex flex-col items-center justify-center rounded-3xl py-20 text-center">
          <Package className="h-10 w-10 text-slate-600" />
          <h3 className="mt-4 text-lg font-semibold text-white">
            No products in this filter yet
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            Browse another category or add new digital products directly from
            the Admin Dashboard.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSelectedCategory("all");
            }}
            className="mt-5 rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/[0.08]"
          >
            Show All Products
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
