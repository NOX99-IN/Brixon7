import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db, products, productCategories, productFiles } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { PublicShell } from "@/components/layout/PublicShell";
import { ProductDetailClient } from "@/components/marketplace/ProductDetailClient";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await ensureSeeded();
  const { slug } = await params;

  const rows = await db
    .select({ product: products, category: productCategories })
    .from(products)
    .leftJoin(productCategories, eq(products.categoryId, productCategories.id))
    .where(eq(products.slug, slug))
    .limit(1);

  if (!rows.length || !rows[0].product.isPublished) {
    notFound();
  }

  const { product, category } = rows[0];
  const files = await db
    .select({
      fileName: productFiles.fileName,
      fileSizeBytes: productFiles.fileSizeBytes,
      version: productFiles.version,
    })
    .from(productFiles)
    .where(eq(productFiles.productId, product.id));

  return (
    <PublicShell>
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/marketplace"
            className="mb-8 inline-flex items-center gap-2 text-xs font-medium text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Marketplace
          </Link>

          <ProductDetailClient
            product={{ ...product, category }}
            files={files}
          />
        </div>
      </section>
    </PublicShell>
  );
}
