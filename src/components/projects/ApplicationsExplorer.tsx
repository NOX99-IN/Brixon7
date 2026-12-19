"use client";

import React, { useMemo, useState } from "react";
import { Search, Layers } from "lucide-react";
import { ProjectCard, type ProjectCardData } from "./ProjectCard";

interface Category {
  id: string;
  name: string;
  slug: string;
}

export function ApplicationsExplorer({
  initialProjects,
  categories,
}: {
  initialProjects: ProjectCardData[];
  categories: Category[];
}) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialProjects.filter((p) => {
      if (selectedCategory !== "all" && p.category?.slug !== selectedCategory) {
        return false;
      }
      if (selectedStatus !== "all" && p.status !== selectedStatus) {
        return false;
      }
      if (q) {
        const hay = `${p.title} ${p.shortDescription} ${(p.techStack || []).join(" ")}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [initialProjects, query, selectedCategory, selectedStatus]);

  return (
    <div>
      {/* Search & Filters */}
      <div className="glass-panel rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search applications, tech stack, features..."
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { value: "all", label: "All Status" },
              { value: "live", label: "Live" },
              { value: "beta", label: "Beta" },
              { value: "coming_soon", label: "Coming Soon" },
            ].map((st) => (
              <button
                key={st.value}
                type="button"
                onClick={() => setSelectedStatus(st.value)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  selectedStatus === st.value
                    ? "bg-violet-600 text-white"
                    : "border border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Pills */}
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
            All Categories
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

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="glass-panel mt-10 flex flex-col items-center justify-center rounded-3xl py-20 text-center">
          <Layers className="h-10 w-10 text-slate-600" />
          <h3 className="mt-4 text-lg font-semibold text-white">
            No matching applications found
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            Try clearing your search query or switching categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSelectedCategory("all");
              setSelectedStatus("all");
            }}
            className="mt-5 rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/[0.08]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}
