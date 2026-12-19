import React from "react";
import type { Metadata } from "next";
import { asc, desc, eq } from "drizzle-orm";
import { db, projects, projectCategories } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { PublicShell } from "@/components/layout/PublicShell";
import { ApplicationsExplorer } from "@/components/projects/ApplicationsExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Applications & Projects",
  description:
    "Explore full-stack SaaS applications, AI automation platforms, and software builds from Brixon7.",
};

export default async function ApplicationsPage() {
  await ensureSeeded();

  const [categories, rows] = await Promise.all([
    db
      .select()
      .from(projectCategories)
      .orderBy(asc(projectCategories.sortOrder), asc(projectCategories.name)),
    db
      .select({ project: projects, category: projectCategories })
      .from(projects)
      .leftJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
      .where(eq(projects.isPublished, true))
      .orderBy(desc(projects.isFeatured), asc(projects.sortOrder), desc(projects.createdAt)),
  ]);

  const list = rows.map((r) => ({
    ...r.project,
    category: r.category,
  }));

  return (
    <PublicShell>
      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-widest text-violet-400">
              Application & Project Showcase
            </span>
            <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-4xl font-bold text-white sm:text-5xl">
              Software Built to Scale.
            </h1>
            <p className="mt-4 text-base text-slate-400">
              Live SaaS platforms, AI workflow systems, FinTech analytics tools,
              and experiments engineered in the Brixon7 lab.
            </p>
          </div>

          <div className="mt-10">
            <ApplicationsExplorer initialProjects={list} categories={categories} />
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
