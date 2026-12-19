"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Edit3,
  Trash2,
  Star,
  Upload,
  Loader2,
  RefreshCw,
  X,
  Eye,
  EyeOff,
  Play,
} from "lucide-react";
import { EmptyState, LoadingBlock, SearchInput } from "./ui";
import { useApp } from "@/components/providers/AppProvider";

interface VideoRow {
  id: string;
  title: string;
  youtubeUrl: string;
  videoId: string;
  thumbnailUrl: string;
  description: string;
  category: string;
  duration: string;
  publishedDate: string | null;
  isFeatured: boolean;
  isPublished: boolean;
}

export function AdminYouTubeTab() {
  const { notify } = useApp();
  const [videos, setVideos] = useState<VideoRow[]>([]);
  const [apiConfigured, setApiConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");

  const [title, setTitle] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [category, setCategory] = useState("SaaS Architecture");
  const [duration, setDuration] = useState("15:00");
  const [description, setDescription] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/youtube", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setVideos(json.videos || []);
        setApiConfigured(Boolean(json.youtubeApiConfigured));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(videos.map((v) => v.category))),
    [videos]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return videos;
    return videos.filter((v) =>
      `${v.title} ${v.category} ${v.description}`.toLowerCase().includes(q)
    );
  }, [videos, search]);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setYoutubeUrl("");
    setThumbnailUrl("");
    setCategory("SaaS Architecture");
    setDuration("15:00");
    setDescription("");
    setIsFeatured(false);
    setIsPublished(true);
  };

  const openEdit = (v: VideoRow) => {
    setEditingId(v.id);
    setTitle(v.title);
    setYoutubeUrl(v.youtubeUrl);
    setThumbnailUrl(v.thumbnailUrl);
    setCategory(v.category);
    setDuration(v.duration);
    setDescription(v.description);
    setIsFeatured(v.isFeatured);
    setIsPublished(v.isPublished);
    setShowForm(true);
  };

  const uploadThumb = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("visibility", "public");
      fd.append("folder", "youtube");
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const json = await res.json();
      if (res.ok && json.publicUrl) {
        setThumbnailUrl(json.publicUrl);
        notify("Thumbnail uploaded.");
      } else {
        notify(json.error || "Upload failed", "error");
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title,
        youtubeUrl,
        thumbnailUrl: thumbnailUrl || undefined,
        category,
        duration,
        description,
        isFeatured,
        isPublished,
      };
      const url = editingId ? `/api/admin/youtube/${editingId}` : "/api/admin/youtube";
      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "Save failed", "error");
        return;
      }
      notify(editingId ? "Video updated!" : "YouTube video added!");
      setShowForm(false);
      resetForm();
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleSyncApi = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/admin/youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_youtube_api" }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify(json.error || "YouTube API sync failed", "error");
        return;
      }
      notify(json.message);
      await load();
    } finally {
      setSyncing(false);
    }
  };

  const toggleField = async (
    v: VideoRow,
    field: "isFeatured" | "isPublished"
  ) => {
    const res = await fetch(`/api/admin/youtube/${v.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: !v[field] }),
    });
    if (res.ok) {
      notify(
        field === "isFeatured"
          ? v.isFeatured
            ? "Removed from featured."
            : "Video featured."
          : v.isPublished
          ? "Video unpublished."
          : "Video published."
      );
      await load();
    }
  };

  const deleteVideo = async (v: VideoRow) => {
    if (!confirm(`Delete "${v.title}" from the public YouTube Hub?`)) return;
    const res = await fetch(`/api/admin/youtube/${v.id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Video deleted.");
      await load();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
            YouTube Content Manager ({videos.length})
          </h2>
          <p className="text-xs text-slate-400">
            Add, edit, feature and publish videos. Updates appear instantly on
            the public YouTube hub and homepage.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncApi}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            Sync API {apiConfigured ? "(Active)" : "(Needs Key)"}
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm((s) => !s);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white"
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? "Close" : "Add Video"}
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="glass-panel space-y-4 rounded-2xl p-6">
          <h3 className="text-sm font-semibold text-white">
            {editingId ? "Edit Video" : "Add YouTube Video"}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Video Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                YouTube URL or Video ID *
              </label>
              <input
                required
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Category</label>
              <input
                list="yt-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              />
              <datalist id="yt-categories">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Duration</label>
              <input
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="14:30"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Custom Thumbnail (auto if blank)
              </label>
              <div className="flex gap-2">
                <input
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  placeholder="https://... or upload"
                  className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
                />
                <label className="inline-flex cursor-pointer items-center rounded-xl border border-white/15 px-2.5 text-slate-300 hover:text-white">
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadThumb(f);
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-6 text-xs text-slate-300">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Feature on Homepage & Hub
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              Published
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {editingId ? "Update Video" : "Publish Video"}
          </button>
        </form>
      )}

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search videos by title, category or description..."
        className="max-w-md"
      />

      {loading ? (
        <LoadingBlock label="Loading videos..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Play className="h-5 w-5" />}
          title="No videos found"
          description="Add YouTube URLs manually or configure YOUTUBE_API_KEY to sync your channel automatically."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((v) => (
            <div key={v.id} className="glass-panel flex gap-4 rounded-2xl p-4">
              <img
                src={v.thumbnailUrl}
                alt={v.title}
                className="h-20 w-32 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <h3 className="line-clamp-2 text-xs font-semibold text-white">
                  {v.title}
                </h3>
                <p className="mt-1 text-[11px] text-violet-300">
                  {v.category} · {v.duration}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                      v.isPublished
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-slate-600/30 text-slate-400"
                    }`}
                  >
                    {v.isPublished ? "Published" : "Draft"}
                  </span>
                  {v.isFeatured && (
                    <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                      Featured
                    </span>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleField(v, "isFeatured")}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10"
                  >
                    <Star className="h-3 w-3" /> {v.isFeatured ? "Unfeature" : "Feature"}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleField(v, "isPublished")}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-white/10"
                  >
                    {v.isPublished ? (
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
                    onClick={() => deleteVideo(v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1 text-[11px] text-red-300 hover:bg-red-500/15"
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
