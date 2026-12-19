"use client";

import React, { useEffect, useState } from "react";
import { Globe, Save, Loader2, Upload, Plus, Trash2 } from "lucide-react";
import { LoadingBlock } from "./ui";
import { useApp } from "@/components/providers/AppProvider";
import type { SiteConfig } from "@/lib/settings";

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none";

export function AdminContentSettingsTab() {
  const { notify } = useApp();
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [skillsText, setSkillsText] = useState("");
  const [techText, setTechText] = useState("");

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.config) {
          setConfig(d.config);
          setSkillsText(
            (d.config.about.skills || [])
              .map(
                (s: { category: string; items: string[] }) =>
                  `${s.category}: ${s.items.join(", ")}`
              )
              .join("\n")
          );
          setTechText((d.config.about.technologies || []).join(", "));
        }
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
        notify(data.error || "Failed to save", "error");
        return;
      }
      setConfig(data.config);
      notify(data.message || "Saved!");
    } finally {
      setSavingKey(null);
    }
  };

  const uploadImage = async (file: File, apply: (url: string) => void) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("visibility", "public");
      fd.append("folder", "content");
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const json = await res.json();
      if (res.ok && json.publicUrl) {
        apply(json.publicUrl);
        notify("Image uploaded.");
      } else {
        notify(json.error || "Upload failed", "error");
      }
    } finally {
      setUploading(false);
    }
  };

  if (loading || !config) return <LoadingBlock label="Loading website content..." />;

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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
          <Globe className="h-5 w-5 text-violet-400" />
          Website Content Manager
        </h2>
        <p className="text-xs text-slate-400">
          Every field below is saved to PostgreSQL and rendered dynamically on
          the public website. No code changes or redeploys required.
        </p>
      </div>

      {/* Homepage */}
      <section className="glass-panel space-y-4 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white">Homepage Hero & Sections</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Hero Badge</label>
            <input
              value={config.homepage.heroBadge}
              onChange={(e) =>
                setConfig({ ...config, homepage: { ...config.homepage, heroBadge: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Hero Headline</label>
            <input
              value={config.homepage.heroHeadline}
              onChange={(e) =>
                setConfig({ ...config, homepage: { ...config.homepage, heroHeadline: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Gradient Highlight</label>
            <input
              value={config.homepage.heroHighlight}
              onChange={(e) =>
                setConfig({ ...config, homepage: { ...config.homepage, heroHighlight: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">What I Build / Technologies (comma separated)</label>
            <input
              value={config.homepage.technologies.join(", ")}
              onChange={(e) =>
                setConfig({
                  ...config,
                  homepage: {
                    ...config.homepage,
                    technologies: e.target.value.split(",").map((t) => t.trim()).filter(Boolean),
                  },
                })
              }
              className={inputCls}
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-300">Hero Description</label>
          <textarea
            rows={3}
            value={config.homepage.heroSubheadline}
            onChange={(e) =>
              setConfig({ ...config, homepage: { ...config.homepage, heroSubheadline: e.target.value } })
            }
            className={inputCls}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">About Section Heading</label>
            <input
              value={config.homepage.aboutHeading}
              onChange={(e) =>
                setConfig({ ...config, homepage: { ...config.homepage, aboutHeading: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">About Section Summary</label>
            <input
              value={config.homepage.aboutSummary}
              onChange={(e) =>
                setConfig({ ...config, homepage: { ...config.homepage, aboutSummary: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Primary CTA Text</label>
            <input
              value={config.homepage.primaryCtaText}
              onChange={(e) =>
                setConfig({ ...config, homepage: { ...config.homepage, primaryCtaText: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Secondary CTA Text</label>
            <input
              value={config.homepage.secondaryCtaText}
              onChange={(e) =>
                setConfig({ ...config, homepage: { ...config.homepage, secondaryCtaText: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Contact CTA Heading</label>
            <input
              value={config.homepage.ctaTitle}
              onChange={(e) =>
                setConfig({ ...config, homepage: { ...config.homepage, ctaTitle: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Contact CTA Description</label>
            <input
              value={config.homepage.ctaDescription}
              onChange={(e) =>
                setConfig({ ...config, homepage: { ...config.homepage, ctaDescription: e.target.value } })
              }
              className={inputCls}
            />
          </div>
        </div>
        {saveBtn("homepage", "Save Homepage Content")}
      </section>

      {/* About / Profile */}
      <section className="glass-panel space-y-4 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white">About Page & Profile Information</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">About Headline</label>
            <input
              value={config.about.headline}
              onChange={(e) => setConfig({ ...config, about: { ...config.about, headline: e.target.value } })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Profile Portrait</label>
            <div className="flex gap-2">
              <input
                value={config.about.portraitUrl}
                onChange={(e) => setConfig({ ...config, about: { ...config.about, portraitUrl: e.target.value } })}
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
                    if (f)
                      uploadImage(f, (url) =>
                        setConfig((prev) =>
                          prev ? { ...prev, about: { ...prev.about, portraitUrl: url } } : prev
                        )
                      );
                  }}
                />
              </label>
            </div>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-300">Personal Introduction</label>
          <textarea
            rows={3}
            value={config.about.intro}
            onChange={(e) => setConfig({ ...config, about: { ...config.about, intro: e.target.value } })}
            className={inputCls}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Mission</label>
            <textarea
              rows={3}
              value={config.about.mission}
              onChange={(e) => setConfig({ ...config, about: { ...config.about, mission: e.target.value } })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Vision</label>
            <textarea
              rows={3}
              value={config.about.vision}
              onChange={(e) => setConfig({ ...config, about: { ...config.about, vision: e.target.value } })}
              className={inputCls}
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">
              Skills (one category per line: "Category: skill, skill")
            </label>
            <textarea
              rows={4}
              value={skillsText}
              onChange={(e) => {
                setSkillsText(e.target.value);
                const parsed = e.target.value
                  .split("\n")
                  .map((line) => line.trim())
                  .filter(Boolean)
                  .map((line) => {
                    const [category, items] = line.split(":");
                    return {
                      category: (category || "Skills").trim(),
                      items: (items || "")
                        .split(",")
                        .map((i) => i.trim())
                        .filter(Boolean),
                    };
                  });
                setConfig((prev) =>
                  prev ? { ...prev, about: { ...prev.about, skills: parsed } } : prev
                );
              }}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">
              Technologies I Use (comma separated)
            </label>
            <textarea
              rows={4}
              value={techText}
              onChange={(e) => {
                setTechText(e.target.value);
                setConfig((prev) =>
                  prev
                    ? {
                        ...prev,
                        about: {
                          ...prev.about,
                          technologies: e.target.value
                            .split(",")
                            .map((t) => t.trim())
                            .filter(Boolean),
                        },
                      }
                    : prev
                );
              }}
              className={inputCls}
            />
          </div>
        </div>
        {saveBtn("about", "Save About & Profile")}
      </section>

      {/* Contact + Footer */}
      <section className="glass-panel space-y-4 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white">Contact Information</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Business Email</label>
            <input
              value={config.contact.businessEmail}
              onChange={(e) => setConfig({ ...config, contact: { ...config.contact, businessEmail: e.target.value } })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">WhatsApp Number</label>
            <input
              value={config.contact.whatsappNumber}
              onChange={(e) => setConfig({ ...config, contact: { ...config.contact, whatsappNumber: e.target.value } })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Location</label>
            <input
              value={config.contact.location}
              onChange={(e) => setConfig({ ...config, contact: { ...config.contact, location: e.target.value } })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Availability</label>
            <input
              value={config.contact.availability}
              onChange={(e) => setConfig({ ...config, contact: { ...config.contact, availability: e.target.value } })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Response Time</label>
            <input
              value={config.contact.responseTime}
              onChange={(e) => setConfig({ ...config, contact: { ...config.contact, responseTime: e.target.value } })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">WhatsApp Prefill Message</label>
            <input
              value={config.contact.whatsappPrefill}
              onChange={(e) => setConfig({ ...config, contact: { ...config.contact, whatsappPrefill: e.target.value } })}
              className={inputCls}
            />
          </div>
        </div>
        {saveBtn("contact", "Save Contact Information")}
      </section>

      {/* Footer + Navigation */}
      <section className="glass-panel space-y-4 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white">Footer Content & Navigation Links</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Footer Description</label>
            <textarea
              rows={3}
              value={config.footer.description}
              onChange={(e) =>
                setConfig({ ...config, footer: { ...config.footer, description: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Copyright Suffix</label>
              <input
                value={config.footer.copyright}
                onChange={(e) =>
                  setConfig({ ...config, footer: { ...config.footer, copyright: e.target.value } })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Footer Badge Text</label>
              <input
                value={config.footer.badgeText}
                onChange={(e) =>
                  setConfig({ ...config, footer: { ...config.footer, badgeText: e.target.value } })
                }
                className={inputCls}
              />
            </div>
          </div>
        </div>
        {saveBtn("footer", "Save Footer Content")}

        <div className="border-t border-white/10 pt-4">
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-200">
              Navigation Links (used by the public header)
            </label>
            <button
              type="button"
              onClick={() =>
                setConfig({
                  ...config,
                  navigation: [...config.navigation, { label: "New Link", href: "/" }],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border border-violet-500/40 bg-violet-600/15 px-2.5 py-1.5 text-[11px] font-semibold text-violet-200"
            >
              <Plus className="h-3 w-3" /> Add Link
            </button>
          </div>
          <div className="space-y-2">
            {config.navigation.map((link, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  value={link.label}
                  onChange={(e) => {
                    const next = [...config.navigation];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setConfig({ ...config, navigation: next });
                  }}
                  placeholder="Label"
                  className="w-1/3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
                />
                <input
                  value={link.href}
                  onChange={(e) => {
                    const next = [...config.navigation];
                    next[idx] = { ...next[idx], href: e.target.value };
                    setConfig({ ...config, navigation: next });
                  }}
                  placeholder="/path"
                  className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-white focus:border-violet-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    setConfig({
                      ...config,
                      navigation: config.navigation.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-red-400 hover:text-red-300"
                  aria-label="Remove link"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          {saveBtn("navigation", "Save Navigation Links")}
        </div>
      </section>

      {/* SEO */}
      <section className="glass-panel space-y-4 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white">SEO Metadata</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Site Title</label>
            <input
              value={config.seo.siteTitle}
              onChange={(e) => setConfig({ ...config, seo: { ...config.seo, siteTitle: e.target.value } })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Keywords (comma separated)</label>
            <input
              value={config.seo.keywords}
              onChange={(e) => setConfig({ ...config, seo: { ...config.seo, keywords: e.target.value } })}
              className={inputCls}
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Meta Description</label>
            <textarea
              rows={3}
              value={config.seo.metaDescription}
              onChange={(e) =>
                setConfig({ ...config, seo: { ...config.seo, metaDescription: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Open Graph Image URL</label>
            <input
              value={config.seo.ogImage}
              onChange={(e) => setConfig({ ...config, seo: { ...config.seo, ogImage: e.target.value } })}
              className={inputCls}
            />
          </div>
        </div>
        {saveBtn("seo", "Save SEO Metadata")}
      </section>
    </div>
  );
}
