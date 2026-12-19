"use client";

import React, { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  Upload,
  Loader2,
  Star,
  X,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";

interface ProjectCategory {
  id: string;
  name: string;
  slug: string;
}

interface ProjectRow {
  id: string;
  title: string;
  slug: string;
  thumbnailUrl: string;
  shortDescription: string;
  detailedDescription: string;
  categoryId: string | null;
  techStack: string[];
  liveDemoUrl: string | null;
  githubUrl: string | null;
  status: string;
  isFeatured: boolean;
  isPublished: boolean;
  images: { id: string; imageUrl: string; caption: string | null }[];
}

export function AdminProjectsTab() {
  const { notify } = useApp();
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [categories, setCategories] = useState<ProjectCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Form fields
  const [title, setTitle] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("/images/project-saas-ai.png");
  const [shortDescription, setShortDescription] = useState("");
  const [detailedDescription, setDetailedDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [techStackStr, setTechStackStr] = useState("Next.js, TypeScript, PostgreSQL");
  const [liveDemoUrl, setLiveDemoUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [status, setStatus] = useState<"live" | "beta" | "coming_soon">("live");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [screenshots, setScreenshots] = useState<{ imageUrl: string; caption: string }[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/projects", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects || []);
        setCategories(data.categories || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setThumbnailUrl("/images/project-saas-ai.png");
    setShortDescription("");
    setDetailedDescription("");
    setCategoryId(categories[0]?.id || "");
    setNewCategoryName("");
    setTechStackStr("Next.js, TypeScript, PostgreSQL");
    setLiveDemoUrl("");
    setGithubUrl("");
    setStatus("live");
    setIsFeatured(false);
    setIsPublished(true);
    setScreenshots([]);
  };

  const openEdit = (p: ProjectRow) => {
    setEditingId(p.id);
    setTitle(p.title);
    setThumbnailUrl(p.thumbnailUrl);
    setShortDescription(p.shortDescription);
    setDetailedDescription(p.detailedDescription);
    setCategoryId(p.categoryId || "");
    setNewCategoryName("");
    setTechStackStr((p.techStack || []).join(", "));
    setLiveDemoUrl(p.liveDemoUrl || "");
    setGithubUrl(p.githubUrl || "");
    setStatus((p.status as "live" | "beta" | "coming_soon") || "live");
    setIsFeatured(p.isFeatured);
    setIsPublished(p.isPublished);
    setScreenshots(
      (p.images || []).map((img) => ({
        imageUrl: img.imageUrl,
        caption: img.caption || "",
      }))
    );
    setShowForm(true);
  };

  const uploadImage = async (
    file: File,
    onDone: (publicUrl: string) => void
  ) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("visibility", "public");
      fd.append("folder", "projects");
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.publicUrl) {
        onDone(data.publicUrl);
        notify("Image uploaded.");
      } else {
        notify(data.error || "Upload failed", "error");
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title,
        thumbnailUrl,
        shortDescription,
        detailedDescription,
        categoryId: categoryId || null,
        newCategoryName: newCategoryName.trim() || undefined,
        techStack: techStackStr
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        liveDemoUrl: liveDemoUrl || null,
        githubUrl: githubUrl || null,
        status,
        isFeatured,
        isPublished,
        screenshots: screenshots.filter((s) => s.imageUrl.trim()),
      };

      const url = editingId
        ? `/api/admin/projects/${editingId}`
        : "/api/admin/projects";
      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Save failed", "error");
        return;
      }
      notify(editingId ? "Project updated!" : "Project created!");
      setShowForm(false);
      resetForm();
      await load();
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (p: ProjectRow) => {
    const res = await fetch(`/api/admin/projects/${p.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !p.isPublished }),
    });
    if (res.ok) {
      notify(p.isPublished ? "Project unpublished." : "Project published!");
      await load();
    }
  };

  const deleteProject = async (id: string) => {
    if (!confirm("Delete this project permanently?")) return;
    const res = await fetch(`/api/admin/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Project deleted.");
      await load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
            Applications & Projects Manager ({projects.length})
          </h2>
          <p className="text-xs text-slate-400">
            Add, edit, upload screenshots, manage categories, and publish live to
            /applications.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowForm((s) => !s);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? "Close Form" : "Add New Application"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="glass-panel space-y-4 rounded-2xl p-6"
        >
          <h3 className="text-sm font-semibold text-white">
            {editingId ? "Edit Application" : "Create New Application"}
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Project Title *
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "live" | "beta" | "coming_soon")
                }
                className="w-full rounded-xl border border-white/10 bg-[#0d0e16] px-3 py-2 text-xs text-white"
              >
                <option value="live">Live</option>
                <option value="beta">Beta</option>
                <option value="coming_soon">Coming Soon</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0d0e16] px-3 py-2 text-xs text-white"
              >
                <option value="">-- Select Category --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Or Create New Category
              </label>
              <input
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="e.g., Developer Tools"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">
              Thumbnail URL or Upload *
            </label>
            <div className="flex gap-2">
              <input
                required
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2 text-xs text-slate-200 hover:bg-white/10">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "..." : "Upload"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadImage(f, setThumbnailUrl);
                  }}
                />
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">
              Short Description *
            </label>
            <input
              required
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">
              Detailed Description *
            </label>
            <textarea
              required
              rows={4}
              value={detailedDescription}
              onChange={(e) => setDetailedDescription(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Tech Stack (comma separated)
              </label>
              <input
                value={techStackStr}
                onChange={(e) => setTechStackStr(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Live Demo URL
              </label>
              <input
                value={liveDemoUrl}
                onChange={(e) => setLiveDemoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                GitHub / Source URL
              </label>
              <input
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          {/* Multiple Screenshots Upload */}
          <div className="rounded-xl border border-white/10 bg-black/25 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">
                Screenshots ({screenshots.length})
              </span>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-violet-500/40 bg-violet-600/15 px-3 py-1.5 text-xs text-violet-200">
                <Upload className="h-3 w-3" />
                Upload Screenshot
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      uploadImage(f, (url) =>
                        setScreenshots((prev) => [
                          ...prev,
                          { imageUrl: url, caption: "" },
                        ])
                      );
                    }
                  }}
                />
              </label>
            </div>
            {screenshots.length > 0 && (
              <div className="mt-3 space-y-2">
                {screenshots.map((sc, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <img
                      src={sc.imageUrl}
                      alt=""
                      className="h-9 w-14 rounded object-cover"
                    />
                    <input
                      value={sc.caption}
                      onChange={(e) =>
                        setScreenshots((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, caption: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Screenshot caption"
                      className="flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setScreenshots((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-300">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Featured on Homepage
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              Published Publicly
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-xs font-semibold text-white"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {editingId ? "Save Changes" : "Create Application"}
          </button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-violet-400" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((p) => (
            <div
              key={p.id}
              className="glass-panel flex gap-4 rounded-2xl p-4"
            >
              <img
                src={p.thumbnailUrl}
                alt={p.title}
                className="h-20 w-28 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="truncate text-sm font-semibold text-white">
                    {p.title}
                  </h3>
                  {p.isFeatured && (
                    <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />
                  )}
                </div>
                <p className="mt-1 line-clamp-1 text-xs text-slate-400">
                  {p.shortDescription}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded-md bg-white/[0.06] px-2 py-0.5 uppercase text-slate-300">
                    {p.status}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 ${
                      p.isPublished
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-slate-500/20 text-slate-400"
                    }`}
                  >
                    {p.isPublished ? "Published" : "Draft"}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/10"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePublish(p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/10"
                  >
                    {p.isPublished ? (
                      <>
                        <EyeOff className="h-3 w-3" /> Unpublish
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" /> Publish
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteProject(p.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1 text-xs text-red-300 hover:bg-red-500/15"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
