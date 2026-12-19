"use client";

import React, { useEffect, useState } from "react";
import {
  Plus,
  Edit3,
  Trash2,
  Loader2,
  X,
  Eye,
  EyeOff,
  Star,
  Upload,
  Briefcase,
  RefreshCw,
} from "lucide-react";
import { EmptyState, LoadingBlock } from "./ui";
import { useApp } from "@/components/providers/AppProvider";
import { formatINR } from "@/lib/utils";

interface ServiceRow {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  features: string[];
  startingPriceInr: number;
  priceLabel: string;
  deliveryTimeline: string;
  category: string;
  coverImageUrl: string | null;
  icon: string;
  isFeatured: boolean;
  isPublished: boolean;
}

const ICONS = ["code", "rocket", "palette", "cpu", "building", "trending-up"];

export function AdminServicesTab() {
  const { notify } = useApp();
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Development");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [featuresText, setFeaturesText] = useState("");
  const [startingPriceInr, setStartingPriceInr] = useState("25000");
  const [deliveryTimeline, setDeliveryTimeline] = useState("2-3 weeks");
  const [icon, setIcon] = useState("code");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/services", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setServices(json.services || []);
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
    setCategory("Development");
    setShortDescription("");
    setDescription("");
    setFeaturesText("");
    setStartingPriceInr("25000");
    setDeliveryTimeline("2-3 weeks");
    setIcon("code");
    setCoverImageUrl("");
    setIsFeatured(false);
    setIsPublished(true);
  };

  const openEdit = (s: ServiceRow) => {
    setEditingId(s.id);
    setTitle(s.title);
    setCategory(s.category || "Development");
    setShortDescription(s.shortDescription);
    setDescription(s.description);
    setFeaturesText((s.features || []).join("\n"));
    setStartingPriceInr(String(s.startingPriceInr));
    setDeliveryTimeline(s.deliveryTimeline);
    setIcon(s.icon || "code");
    setCoverImageUrl(s.coverImageUrl || "");
    setIsFeatured(s.isFeatured);
    setIsPublished(s.isPublished);
    setShowForm(true);
  };

  const uploadImage = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("visibility", "public");
      fd.append("folder", "services");
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const json = await res.json();
      if (res.ok && json.publicUrl) {
        setCoverImageUrl(json.publicUrl);
        notify("Service image uploaded.");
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
        category,
        shortDescription,
        description,
        features: featuresText
          .split("\n")
          .map((f) => f.trim())
          .filter(Boolean),
        startingPriceInr: Math.max(0, Number(startingPriceInr || 0)),
        deliveryTimeline,
        icon,
        coverImageUrl: coverImageUrl || null,
        isFeatured,
        isPublished,
      };
      const url = editingId
        ? `/api/admin/services/${editingId}`
        : "/api/admin/services";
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
      notify(editingId ? "Service updated!" : "Service created!");
      setShowForm(false);
      resetForm();
      await load();
    } finally {
      setSaving(false);
    }
  };

  const toggleField = async (
    s: ServiceRow,
    field: "isPublished" | "isFeatured"
  ) => {
    const res = await fetch(`/api/admin/services/${s.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: !s[field] }),
    });
    if (res.ok) {
      notify(
        field === "isPublished"
          ? s.isPublished
            ? "Service unpublished."
            : "Service published."
          : s.isFeatured
          ? "Removed from featured."
          : "Service featured."
      );
      await load();
    }
  };

  const deleteService = async (s: ServiceRow) => {
    if (!confirm(`Delete service "${s.title}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/services/${s.id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Service deleted.");
      await load();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
            Services Manager ({services.length})
          </h2>
          <p className="text-xs text-slate-400">
            Manage professional service offerings, pricing, timelines and cover
            images. Published services appear instantly on the public Services
            page.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm((s) => !s);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white"
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? "Close" : "Add Service"}
          </button>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-300 hover:text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="glass-panel space-y-4 rounded-2xl p-6">
          <h3 className="text-sm font-semibold text-white">
            {editingId ? "Edit Service" : "Create New Service"}
          </h3>

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-slate-300">Service Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Category</label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Development"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Icon</label>
              <select
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0d0e16] px-3 py-2 text-xs text-white"
              >
                {ICONS.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Starting Price (INR) *
              </label>
              <input
                required
                type="number"
                min={0}
                value={startingPriceInr}
                onChange={(e) => setStartingPriceInr(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Delivery Timeline *</label>
              <input
                required
                value={deliveryTimeline}
                onChange={(e) => setDeliveryTimeline(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Cover Image URL / Upload
              </label>
              <div className="flex gap-2">
                <input
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="/images/..."
                  className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
                />
                <label className="inline-flex cursor-pointer items-center rounded-xl border border-white/15 px-2.5 text-slate-300 hover:text-white">
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadImage(f);
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">Short Summary *</label>
            <input
              required
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Detailed Description *</label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Features (one per line)
              </label>
              <textarea
                rows={4}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                placeholder={"Custom Next.js architecture\nTechnical SEO & analytics"}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs text-slate-300">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Feature on Homepage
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
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {editingId ? "Update Service" : "Create Service"}
          </button>
        </form>
      )}

      {loading ? (
        <LoadingBlock label="Loading services..." />
      ) : services.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" />}
          title="No services yet"
          description="Add your professional service offerings to display them on the public Services page."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {services.map((s) => (
            <div key={s.id} className="glass-panel overflow-hidden rounded-2xl">
              {s.coverImageUrl && (
                <img
                  src={s.coverImageUrl}
                  alt={s.title}
                  className="h-32 w-full object-cover"
                />
              )}
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-white">
                        {s.title}
                      </h3>
                      <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[10px] uppercase text-slate-400">
                        {s.category}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-violet-300">
                      {formatINR(s.startingPriceInr)} · {s.deliveryTimeline}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {s.isFeatured && (
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    )}
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                        s.isPublished
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-slate-600/30 text-slate-400"
                      }`}
                    >
                      {s.isPublished ? "Published" : "Draft"}
                    </span>
                  </div>
                </div>

                <p className="mt-2 line-clamp-2 text-xs text-slate-400">
                  {s.shortDescription}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(s)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-white/10"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleField(s, "isPublished")}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-white/10"
                  >
                    {s.isPublished ? (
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
                    onClick={() => toggleField(s, "isFeatured")}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-white/10"
                  >
                    <Star className="h-3 w-3" /> {s.isFeatured ? "Unfeature" : "Feature"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteService(s)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1.5 text-[11px] text-red-300 hover:bg-red-500/15"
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
