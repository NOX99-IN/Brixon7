"use client";

import React, { useEffect, useState } from "react";
import {
  Settings,
  Save,
  Loader2,
  Upload,
  CheckCircle2,
  AlertTriangle,
  CreditCard,
  Mail,
  Share2,
  Building2,
  Database,
} from "lucide-react";
import { LoadingBlock } from "./ui";
import { useApp } from "@/components/providers/AppProvider";
import type { SiteConfig } from "@/lib/settings";

interface IntegrationsInfo {
  razorpay: {
    isConfigured: boolean;
    hasKeyId: boolean;
    hasKeySecret: boolean;
    hasWebhookSecret: boolean;
    mode: string;
  };
  email: { isConfigured: boolean; provider: string; fromEmail: string };
  youtubeDataApi: { isConfigured: boolean; envVar: string };
  supabase: {
    isConfigured: boolean;
    hasUrl?: boolean;
    hasPublishableKey?: boolean;
    hasSecretKey?: boolean;
    isSupabaseDatabase?: boolean;
    projectRef?: string | null;
    envVars: string[];
    note: string;
  };
}

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none";

export function AdminSettingsTab() {
  const { notify } = useApp();
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationsInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.config) setConfig(d.config);
        if (d.integrations) setIntegrations(d.integrations);
      })
      .finally(() => setLoading(false));
  }, []);

  const saveSection = async (key: keyof SiteConfig, value: unknown) => {
    setSavingKey(key);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Failed to save settings", "error");
        return;
      }
      setConfig(data.config);
      notify(data.message || "Settings saved!");
    } finally {
      setSavingKey(null);
    }
  };

  const uploadBrandImage = async (file: File, field: "logoUrl" | "faviconUrl") => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("visibility", "public");
      fd.append("folder", "brand");
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const json = await res.json();
      if (res.ok && json.publicUrl) {
        setConfig((prev) =>
          prev ? { ...prev, brand: { ...prev.brand, [field]: json.publicUrl } } : prev
        );
        notify("Image uploaded. Remember to save brand settings.");
      } else {
        notify(json.error || "Upload failed", "error");
      }
    } finally {
      setUploading(false);
    }
  };

  if (loading || !config) return <LoadingBlock label="Loading platform settings..." />;

  const saveBtn = (key: keyof SiteConfig, label: string) => (
    <button
      type="button"
      disabled={savingKey === key}
      onClick={() => saveSection(key, config[key])}
      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
    >
      {savingKey === key ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Save className="h-3.5 w-3.5" />
      )}
      {label}
    </button>
  );

  const webhookUrl =
    typeof window !== "undefined" ? `${window.location.origin}/api/webhooks/razorpay` : "";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
          <Settings className="h-5 w-5 text-violet-400" />
          Super Admin Settings
        </h2>
        <p className="text-xs text-slate-400">
          General branding, payment, email and social integration status. Secret
          keys are read exclusively from server environment variables and are
          never stored in the browser or database.
        </p>
      </div>

      {/* General */}
      <section className="glass-panel space-y-4 rounded-2xl p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Building2 className="h-4 w-4 text-violet-400" /> General Settings
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Website Name</label>
            <input
              value={config.brand.name}
              onChange={(e) => setConfig({ ...config, brand: { ...config.brand, name: e.target.value } })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Tagline / Description</label>
            <input
              value={config.brand.tagline}
              onChange={(e) => setConfig({ ...config, brand: { ...config.brand, tagline: e.target.value } })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Logo Text</label>
            <input
              value={config.brand.logoText}
              onChange={(e) => setConfig({ ...config, brand: { ...config.brand, logoText: e.target.value } })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Logo Image URL</label>
            <div className="flex gap-2">
              <input
                value={config.brand.logoUrl}
                onChange={(e) => setConfig({ ...config, brand: { ...config.brand, logoUrl: e.target.value } })}
                placeholder="/images/logo.png"
                className={inputCls}
              />
              <label className="inline-flex cursor-pointer items-center rounded-xl border border-white/15 px-2.5 text-slate-300 hover:text-white">
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadBrandImage(f, "logoUrl");
                  }}
                />
              </label>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Favicon URL</label>
            <div className="flex gap-2">
              <input
                value={config.brand.faviconUrl}
                onChange={(e) => setConfig({ ...config, brand: { ...config.brand, faviconUrl: e.target.value } })}
                placeholder="/favicon.ico"
                className={inputCls}
              />
              <label className="inline-flex cursor-pointer items-center rounded-xl border border-white/15 px-2.5 text-slate-300 hover:text-white">
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadBrandImage(f, "faviconUrl");
                  }}
                />
              </label>
            </div>
          </div>
          <div className="flex items-end gap-4">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Primary Accent</label>
              <input
                type="color"
                value={config.brand.primaryColor}
                onChange={(e) =>
                  setConfig({ ...config, brand: { ...config.brand, primaryColor: e.target.value } })
                }
                className="h-9 w-16 cursor-pointer rounded-lg border border-white/10 bg-transparent"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Secondary Accent</label>
              <input
                type="color"
                value={config.brand.secondaryColor}
                onChange={(e) =>
                  setConfig({ ...config, brand: { ...config.brand, secondaryColor: e.target.value } })
                }
                className="h-9 w-16 cursor-pointer rounded-lg border border-white/10 bg-transparent"
              />
            </div>
          </div>
        </div>
        {saveBtn("brand", "Save General Settings")}
      </section>

      {/* Payments */}
      {integrations && (
        <section className="glass-panel space-y-4 rounded-2xl p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <CreditCard className="h-4 w-4 text-emerald-400" /> Payment Settings
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-black/30 p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">Razorpay Configuration</span>
                {integrations.razorpay.isConfigured ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Configured ({integrations.razorpay.mode})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5" /> Credentials required
                  </span>
                )}
              </div>
              <ul className="mt-2.5 space-y-1 font-mono text-[11px] text-slate-400">
                <li>RAZORPAY_KEY_ID: {integrations.razorpay.hasKeyId ? "Set ✓" : "Missing ✗"}</li>
                <li>RAZORPAY_KEY_SECRET: {integrations.razorpay.hasKeySecret ? "Set ✓" : "Missing ✗"}</li>
                <li>RAZORPAY_WEBHOOK_SECRET: {integrations.razorpay.hasWebhookSecret ? "Set ✓" : "Missing ✗"}</li>
              </ul>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/30 p-4 text-xs">
              <p className="font-semibold text-white">Webhook Status</p>
              <p className="mt-2 text-[11px] text-slate-400">
                Register this endpoint in your Razorpay Dashboard for{" "}
                <span className="font-mono text-violet-300">payment.captured</span>,{" "}
                <span className="font-mono text-violet-300">order.paid</span>,{" "}
                <span className="font-mono text-violet-300">payment.failed</span> and{" "}
                <span className="font-mono text-violet-300">refund.processed</span>:
              </p>
              <p className="mt-2 break-all rounded-lg bg-black/40 px-2.5 py-1.5 font-mono text-[11px] text-emerald-300">
                {webhookUrl}
              </p>
              <p className="mt-2 text-[11px] text-slate-500">
                Signature verification is enforced server-side using HMAC-SHA256.
              </p>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Payment activation is intentionally environment-driven for security.
            No manual override can mark an unverified payment as successful.
          </p>
        </section>
      )}

      {/* Supabase Database & Client */}
      {integrations?.supabase && (
        <section className="glass-panel space-y-3 rounded-2xl p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Database className="h-4 w-4 text-emerald-400" /> Supabase Connection
          </h3>
          <div className="grid gap-4 md:grid-cols-2 text-xs">
            <div className="rounded-xl border border-white/10 bg-black/30 p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">Supabase API & Client SDK</span>
                {integrations.supabase.isConfigured ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Connected
                    {integrations.supabase.projectRef
                      ? ` (${integrations.supabase.projectRef})`
                      : ""}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5" /> Configuration required
                  </span>
                )}
              </div>
              <ul className="mt-2.5 space-y-1 font-mono text-[11px] text-slate-400">
                <li>NEXT_PUBLIC_SUPABASE_URL: {integrations.supabase.hasUrl ? "Set ✓" : "Missing ✗"}</li>
                <li>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: {integrations.supabase.hasPublishableKey ? "Set ✓" : "Missing ✗"}</li>
                <li>SUPABASE_SECRET_KEY: {integrations.supabase.hasSecretKey ? "Set ✓" : "Optional / Missing"}</li>
                <li>DATABASE_URL (Supabase Postgres): {integrations.supabase.isSupabaseDatabase ? "Supabase ✓" : "Local / Unset"}</li>
              </ul>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/30 p-4">
              <p className="font-semibold text-white">Architecture Note</p>
              <p className="mt-2 text-[11px] text-slate-400">
                {integrations.supabase.note}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Email */}
      {integrations && (
        <section className="glass-panel space-y-3 rounded-2xl p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Mail className="h-4 w-4 text-blue-400" /> Email Settings
          </h3>
          <div className="grid gap-4 md:grid-cols-2 text-xs">
            <div className="rounded-xl border border-white/10 bg-black/30 p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">Transactional Email (Resend)</span>
                {integrations.email.isConfigured ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5" /> Not configured
                  </span>
                )}
              </div>
              <p className="mt-2 font-mono text-[11px] text-slate-400">
                From: {integrations.email.fromEmail}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Required env vars: RESEND_API_KEY, EMAIL_FROM
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/30 p-4">
              <p className="font-semibold text-white">Business Contact Email</p>
              <p className="mt-2 text-[11px] text-slate-400">
                {config.contact.businessEmail}
              </p>
              <p className="mt-2 text-[11px] text-slate-500">
                Automated notifications are always written to the admin
                notification center for: new orders, verified payments, failed
                payments, new customers, new inquiries, chat messages and product
                purchases.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Social */}
      <section className="glass-panel space-y-4 rounded-2xl p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Share2 className="h-4 w-4 text-violet-400" /> Social Settings
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {(["youtube", "instagram", "facebook", "linkedin", "github", "twitter", "discord"] as const).map(
            (key) => (
              <div key={key}>
                <label className="mb-1 block text-xs capitalize text-slate-300">
                  {key === "twitter" ? "X / Twitter" : key}
                </label>
                <input
                  value={config.social[key] || ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      social: { ...config.social, [key]: e.target.value },
                    })
                  }
                  placeholder={`https://${key}.com/...`}
                  className={inputCls}
                />
              </div>
            )
          )}
        </div>
        {saveBtn("social", "Save Social Links")}
      </section>
    </div>
  );
}
