"use client";

import React, { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  Upload,
  FileDown,
  Loader2,
  X,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { formatBytes, formatINR } from "@/lib/utils";

interface ProdCategory {
  id: string;
  name: string;
  slug: string;
}

interface ProductRow {
  id: string;
  title: string;
  slug: string;
  thumbnailUrl: string;
  galleryImages: string[];
  shortDescription: string;
  description: string;
  features: string[];
  priceInr: number;
  discountPriceInr: number | null;
  categoryId: string | null;
  previewUrl: string | null;
  inventory: number | null;
  isFeatured: boolean;
  isPublished: boolean;
  salesCount: number;
  downloads?: number;
  files: { id: string; fileName: string; fileSizeBytes: number; version: string }[];
}

export function AdminProductsTab() {
  const { notify } = useApp();
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<ProdCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [title, setTitle] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("/images/product-uikit.png");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [featuresText, setFeaturesText] = useState("");
  const [priceInr, setPriceInr] = useState("1999");
  const [discountPriceInr, setDiscountPriceInr] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [inventory, setInventory] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [uploadedFile, setUploadedFile] = useState<{
    fileName: string;
    filePath: string;
    fileSizeBytes: number;
    mimeType: string;
    version: string;
  } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/products", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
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
    setThumbnailUrl("/images/product-uikit.png");
    setShortDescription("");
    setDescription("");
    setFeaturesText("");
    setPriceInr("1999");
    setDiscountPriceInr("");
    setCategoryId(categories[0]?.id || "");
    setPreviewUrl("");
    setInventory("");
    setIsFeatured(false);
    setIsPublished(true);
    setUploadedFile(null);
  };

  const openEdit = (p: ProductRow) => {
    setEditingId(p.id);
    setTitle(p.title);
    setThumbnailUrl(p.thumbnailUrl);
    setShortDescription(p.shortDescription);
    setDescription(p.description);
    setFeaturesText((p.features || []).join("\n"));
    setPriceInr(String(p.priceInr));
    setDiscountPriceInr(p.discountPriceInr !== null ? String(p.discountPriceInr) : "");
    setCategoryId(p.categoryId || "");
    setPreviewUrl(p.previewUrl || "");
    setInventory(p.inventory !== null ? String(p.inventory) : "");
    setIsFeatured(p.isFeatured);
    setIsPublished(p.isPublished);
    setUploadedFile(null);
    setShowForm(true);
  };

  const handleUpload = async (
    file: File,
    visibility: "public" | "private"
  ) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("visibility", visibility);
      fd.append("folder", "products");
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Upload failed", "error");
        return;
      }
      if (visibility === "public" && data.publicUrl) {
        setThumbnailUrl(data.publicUrl);
        notify("Product image uploaded.");
      } else {
        setUploadedFile({
          fileName: data.fileName,
          filePath: data.filePath,
          fileSizeBytes: data.fileSizeBytes,
          mimeType: data.mimeType,
          version: "1.0.0",
        });
        notify(`Private download "${data.fileName}" attached!`);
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
        galleryImages: [thumbnailUrl],
        shortDescription,
        description,
        features: featuresText
          .split("\n")
          .map((f) => f.trim())
          .filter(Boolean),
        priceInr: Math.max(0, Number(priceInr || 0)),
        discountPriceInr:
          discountPriceInr.trim() !== ""
            ? Math.max(0, Number(discountPriceInr))
            : null,
        categoryId: categoryId || null,
        previewUrl: previewUrl || null,
        inventory: inventory.trim() !== "" ? Math.max(0, Number(inventory)) : null,
        isFeatured,
        isPublished,
        file: uploadedFile,
      };

      const url = editingId
        ? `/api/admin/products/${editingId}`
        : "/api/admin/products";
      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Failed to save product", "error");
        return;
      }
      notify(editingId ? "Product updated!" : "Digital product added!");
      setShowForm(false);
      resetForm();
      await load();
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (p: ProductRow) => {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !p.isPublished }),
    });
    if (res.ok) {
      notify(p.isPublished ? "Product unpublished." : "Product published!");
      await load();
    }
  };

  const deleteProduct = async (id: string) => {
    if (!confirm("Delete this digital product permanently?")) return;
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Product deleted.");
      await load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
            Digital Products Manager ({products.length})
          </h2>
          <p className="text-xs text-slate-400">
            Manage marketplace listings, pricing, discounts, and private
            downloadable digital files.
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
          {showForm ? "Close Form" : "Add Digital Product"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="glass-panel space-y-4 rounded-2xl p-6"
        >
          <h3 className="text-sm font-semibold text-white">
            {editingId ? "Edit Digital Product" : "Add New Digital Product"}
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Product Title *
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Product Category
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
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Price (INR) * — use 0 for Free
              </label>
              <input
                required
                type="number"
                min={0}
                value={priceInr}
                onChange={(e) => setPriceInr(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Discount Price (INR, optional)
              </label>
              <input
                type="number"
                min={0}
                value={discountPriceInr}
                onChange={(e) => setDiscountPriceInr(e.target.value)}
                placeholder="Leave blank for no discount"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Inventory (blank = unlimited)
              </label>
              <input
                type="number"
                min={0}
                value={inventory}
                onChange={(e) => setInventory(e.target.value)}
                placeholder="Unlimited"
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Thumbnail Image URL / Upload *
              </label>
              <div className="flex gap-2">
                <input
                  required
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2 text-xs text-slate-200">
                  <Upload className="h-3.5 w-3.5" />
                  Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUpload(f, "public");
                    }}
                  />
                </label>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Live Preview URL (Optional)
              </label>
              <input
                value={previewUrl}
                onChange={(e) => setPreviewUrl(e.target.value)}
                placeholder="https://... or /applications/..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          {/* Private Downloadable File Upload */}
          <div className="rounded-xl border border-violet-500/30 bg-violet-600/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <FileDown className="h-4 w-4 text-violet-300" />
                  Private Downloadable Digital File
                </p>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  Stored securely in private storage; unlocked only via signed
                  tokens after verified payment.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-500">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "Uploading..." : "Upload Product File"}
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload(f, "private");
                  }}
                />
              </label>
            </div>
            {uploadedFile && (
              <p className="mt-2 font-mono text-xs text-emerald-300">
                Attached: {uploadedFile.fileName} (
                {formatBytes(uploadedFile.fileSizeBytes)})
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">
              Short Summary *
            </label>
            <input
              required
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Full Description *
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">
                Key Features (one per line)
              </label>
              <textarea
                rows={4}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                placeholder={"65+ dark SaaS components\nLifetime free updates"}
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white"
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
              Featured Product
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              Published in Marketplace
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-xs font-semibold text-white"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {editingId ? "Update Product" : "Publish Digital Product"}
          </button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-violet-400" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {products.map((p) => (
            <div key={p.id} className="glass-panel flex gap-4 rounded-2xl p-4">
              <img
                src={p.thumbnailUrl}
                alt={p.title}
                className="h-20 w-24 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold text-white">
                  {p.title}
                </h3>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-sm font-bold text-violet-300">
                    {formatINR(p.discountPriceInr ?? p.priceInr)}
                  </span>
                  {p.discountPriceInr !== null && p.discountPriceInr < p.priceInr && (
                    <span className="font-mono text-xs text-slate-500 line-through">
                      {formatINR(p.priceInr)}
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400">
                    · {p.files.length} file(s) · {p.salesCount} sold · {p.downloads ?? 0} download(s)
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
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
                    onClick={() => deleteProduct(p.id)}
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
