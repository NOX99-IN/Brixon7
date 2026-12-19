import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ArrowLeft, ExternalLink, Layers, CheckCircle2 } from "lucide-react";
import { db, projects, projectCategories, projectImages } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { PublicShell } from "@/components/layout/PublicShell";
import { GitHubIcon } from "@/components/ui/BrandIcons";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await ensureSeeded();
  const { slug } = await params;

  const rows = await db
    .select({ project: projects, category: projectCategories })
    .from(projects)
    .leftJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
    .where(eq(projects.slug, slug))
    .limit(1);

  if (!rows.length || !rows[0].project.isPublished) {
    notFound();
  }

  const { project, category } = rows[0];
  const screenshots = await db
    .select()
    .from(projectImages)
    .where(eq(projectImages.projectId, project.id))
    .orderBy(asc(projectImages.sortOrder));

  const statusLabel =
    project.status === "live"
      ? "Live in Production"
      : project.status === "beta"
      ? "Public Beta"
      : "Coming Soon";

  return (
    <PublicShell>
      <article className="py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/applications"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Applications
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {statusLabel}
            </span>
            {category && (
              <span className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-xs text-slate-300">
                {category.name}
              </span>
            )}
          </div>

          <h1 className="mt-4 font-[family-name:var(--font-space-grotesk)] text-3xl font-bold text-white sm:text-5xl">
            {project.title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {project.shortDescription}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {project.liveDemoUrl && (
              <a
                href={project.liveDemoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition hover:brightness-110"
              >
                Launch Live Demo
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.09]"
              >
                <GitHubIcon className="h-4 w-4" />
                View Source Code
              </a>
            )}
            <Link
              href={`/services?select=${encodeURIComponent("Website Development")}#inquiry`}
              className="inline-flex items-center gap-2 rounded-xl border border-violet-500/35 bg-violet-600/10 px-5 py-3 text-sm font-semibold text-violet-200 transition hover:bg-violet-600/20"
            >
              Build Something Similar
            </Link>
          </div>

          {/* Primary Showcase Image */}
          <div className="glass-panel mt-10 overflow-hidden rounded-3xl p-2.5">
            <img
              src={project.thumbnailUrl}
              alt={project.title}
              className="aspect-[16/9] w-full rounded-2xl object-cover"
            />
          </div>

          {/* Details + Tech Stack */}
          <div className="mt-12 grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
                Architecture & Overview
              </h2>
              <div className="mt-4 space-y-4 whitespace-pre-line text-sm leading-relaxed text-slate-300 sm:text-base">
                {project.detailedDescription}
              </div>

              {screenshots.length > 0 && (
                <div className="mt-12">
                  <h3 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
                    Application Screenshots
                  </h3>
                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    {screenshots.map((sc) => (
                      <figure
                        key={sc.id}
                        className="glass-panel overflow-hidden rounded-2xl p-2"
                      >
                        <img
                          src={sc.imageUrl}
                          alt={sc.caption || project.title}
                          loading="lazy"
                          className="aspect-video w-full rounded-xl object-cover"
                        />
                        {sc.caption && (
                          <figcaption className="px-2 pt-2.5 pb-1 text-xs text-slate-400">
                            {sc.caption}
                          </figcaption>
                        )}
                      </figure>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <aside className="lg:col-span-4">
              <div className="glass-panel sticky top-24 rounded-2xl p-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Layers className="h-4 w-4 text-violet-400" />
                  Technology Stack
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {(project.techStack || []).map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono text-xs text-slate-200"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-xs text-slate-300">
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    Responsive Dark-First Architecture
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-violet-400" />
                    Production-Tested Scalability
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </article>
    </PublicShell>
  );
}
