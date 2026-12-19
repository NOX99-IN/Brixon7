import React from "react";
import type { Metadata } from "next";
import { asc, desc, eq } from "drizzle-orm";
import { ShieldCheck, Zap, Download } from "lucide-react";
import { db, products, productCategories } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { PublicShell } from "@/components/layout/PublicShell";
import { MarketplaceExplorer } from "@/components/marketplace/MarketplaceExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Digital Marketplace",
  description:
    "Shop production website templates, dark UI kits, e-books, Notion systems, AI prompt vaults, and source code from Brixon7.",
};

export default async function MarketplacePage() {
  await ensureSeeded();

  const [categories, rows] = await Promise.all([
    db
      .select()
      .from(productCategories)
      .orderBy(asc(productCategories.sortOrder), asc(productCategories.name)),
    db
      .select({ product: products, category: productCategories })
      .from(products)
      .leftJoin(productCategories, eq(products.categoryId, productCategories.id))
      .where(eq(products.isPublished, true))
      .orderBy(desc(products.isFeatured), desc(products.createdAt)),
  ]);

  const list = rows.map((r) => ({
    ...r.product,
    category: r.category,
  }));

  return (
    <PublicShell>
      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-widest text-blue-400">
                Digital Product Marketplace
              </span>
              <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-4xl font-bold text-white sm:text-5xl">
                Production Assets for Modern Builders.
              </h1>
              <p className="mt-4 text-base text-slate-400">
                Save weeks of engineering and design time with curated Next.js
                templates, UI kits, AI playbooks, and downloadable tools.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Razorpay Verified
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                <Zap className="h-4 w-4 text-violet-400" />
                UPI · Cards · NetBanking
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                <Download className="h-4 w-4 text-blue-400" />
                Instant Signed Downloads
              </span>
            </div>
          </div>

          <div className="mt-10">
            <MarketplaceExplorer initialProducts={list} categories={categories} />
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
