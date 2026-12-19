import React from "react";
import Link from "next/link";
import { ArrowUpRight, ExternalLink } from "lucide-react";
import { GitHubIcon } from "@/components/ui/BrandIcons";

export interface ProjectCardData {
  id: string;
  title: string;
  slug: string;
  thumbnailUrl: string;
  shortDescription: string;
  techStack: string[];
  liveDemoUrl: string | null;
  githubUrl: string | null;
  status: string;
  isFeatured: boolean;
  category?: { name: string; slug: string } | null;
}

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  live: {
    label: "Live",
    cls: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  },
  beta: {
    label: "Beta",
    cls: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  },
  coming_soon: {
    label: "Coming Soon",
    cls: "border-blue-500/40 bg-blue-500/15 text-blue-300",
  },
};

export function ProjectCard({ project }: { project: ProjectCardData }) {
  const statusInfo = STATUS_STYLE[project.status] ?? STATUS_STYLE.live;

  return (
    <article className="glass-panel glass-panel-hover group flex flex-col overflow-hidden rounded-2xl">
      <Link
        href={`/applications/${project.slug}`}
        className="relative aspect-[16/10] w-full overflow-hidden bg-[#0c0d14]"
      >
        <img
          src={project.thumbnailUrl}
          alt={project.title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090a10] via-transparent to-transparent opacity-80" />
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md ${statusInfo.cls}`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {statusInfo.label}
          </span>
          {project.category && (
            <span className="rounded-full border border-white/15 bg-black/70 px-2.5 py-0.5 text-[11px] text-slate-300 backdrop-blur-md">
              {project.category.name}
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <Link
          href={`/applications/${project.slug}`}
          className="group/title flex items-start justify-between gap-2"
        >
          <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-white transition group-hover/title:text-violet-300">
            {project.title}
          </h3>
          <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-slate-500 transition group-hover/title:text-violet-400" />
        </Link>

        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-400">
          {project.shortDescription}
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {(project.techStack || []).slice(0, 4).map((tech) => (
            <span
              key={tech}
              className="rounded-md border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-slate-300"
            >
              {tech}
            </span>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4 text-xs">
          <Link
            href={`/applications/${project.slug}`}
            className="font-semibold text-violet-300 transition hover:text-violet-200"
          >
            View Case Study →
          </Link>
          <div className="flex items-center gap-3">
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="text-slate-400 transition hover:text-white"
                aria-label={`${project.title} Source Code`}
              >
                <GitHubIcon className="h-4 w-4" />
              </a>
            )}
            {project.liveDemoUrl && (
              <a
                href={project.liveDemoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-slate-300 transition hover:text-white"
              >
                Live
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
