import React, { Suspense } from "react";
import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db, services } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { PublicShell } from "@/components/layout/PublicShell";
import { ServicesClient } from "@/components/services/ServicesClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Professional Services",
  description:
    "Website Development, Landing Pages, UI/UX Design, AI Automation, Business Website Solutions, and Digital Marketing by Brixon7.",
};

export default async function ServicesPage() {
  await ensureSeeded();
  const rows = await db
    .select()
    .from(services)
    .where(eq(services.isPublished, true))
    .orderBy(asc(services.sortOrder), asc(services.createdAt));

  return (
    <PublicShell>
      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="text-xs font-semibold uppercase tracking-widest text-violet-400">
              Services Marketplace
            </span>
            <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-4xl font-bold text-white sm:text-5xl">
              High-Impact Engineering, Design & AI Automation.
            </h1>
            <p className="mt-4 text-base text-slate-400">
              Transparent starting pricing, clear delivery timelines, and direct
              execution from architecture to launch.
            </p>
          </div>

          <div className="mt-12">
            <Suspense fallback={<div className="text-sm text-slate-400">Loading services...</div>}>
              <ServicesClient services={rows} />
            </Suspense>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
