"use client";

import React, { useState } from "react";
import {
  Mail,
  MapPin,
  Clock,
  Send,
  Loader2,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { useApp } from "@/components/providers/AppProvider";
import {
  WhatsAppIcon,
  GitHubIcon,
  YouTubeIcon,
  TwitterIcon,
  LinkedInIcon,
} from "@/components/ui/BrandIcons";

export default function ContactPage() {
  const { siteConfig, notify } = useApp();
  const { contact, social } = siteConfig;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [inquiryType, setInquiryType] = useState<
    "general" | "business" | "partnership" | "support"
  >("business");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const cleanWa = contact.whatsappNumber.replace(/[^\d]/g, "");
  const whatsappUrl = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    contact.whatsappPrefill
  )}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          inquiryType,
          subject,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Could not send message", "error");
        return;
      }
      setSent(true);
      setSubject("");
      setMessage("");
      notify("Message saved to Brixon7 inbox!");
    } finally {
      setSending(false);
    }
  };

  return (
    <PublicShell>
      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-600/10 px-3 py-1 text-xs font-semibold text-violet-200">
              <Sparkles className="h-3.5 w-3.5 text-violet-400" />
              Direct Communication
            </span>
            <h1 className="mt-4 font-[family-name:var(--font-space-grotesk)] text-4xl font-bold text-white sm:text-5xl">
              Let&apos;s Build Together.
            </h1>
            <p className="mt-4 text-base text-slate-400">
              Reach out for custom software builds, business partnerships,
              sponsorships, or digital product support.
            </p>
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-12">
            {/* Contact Channels */}
            <div className="space-y-5 lg:col-span-5">
              <div className="glass-panel rounded-3xl p-6">
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-white">
                  Direct Channels
                </h2>
                <div className="mt-5 space-y-4">
                  <a
                    href={`mailto:${contact.businessEmail}`}
                    className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-violet-500/40"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600/20 text-violet-300">
                      <Mail className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Business Email</p>
                      <p className="text-sm font-semibold text-white">
                        {contact.businessEmail}
                      </p>
                    </div>
                  </a>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 transition hover:bg-emerald-500/20"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
                      <WhatsAppIcon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs text-emerald-300/90">
                        Instant WhatsApp Chat
                      </p>
                      <p className="text-sm font-semibold text-white">
                        +91 91242 36518
                      </p>
                    </div>
                  </a>
                </div>

                <p className="mt-4 text-sm text-slate-400">
                  Instagram:{" "}
                  <a
                    href="https://instagram.com/kalingapixel"
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-white hover:text-violet-300"
                  >
                    @kalingapixel
                  </a>{" "}
                  (Kalinga Pixel, by Biswaranjan Pradhan)
                </p>

                <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-xs text-slate-400">
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-blue-400" />
                    {contact.location}
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-violet-400" />
                    {contact.responseTime}
                  </p>
                </div>
              </div>

              <div className="glass-panel rounded-3xl p-6">
                <h3 className="text-sm font-semibold text-white">
                  Social Ecosystem
                </h3>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {social.github && (
                    <a
                      href={social.github}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-slate-200 hover:border-violet-500/40"
                    >
                      <GitHubIcon className="h-4 w-4" /> GitHub
                    </a>
                  )}
                  {social.youtube && (
                    <a
                      href={social.youtube}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-slate-200 hover:border-rose-500/40"
                    >
                      <YouTubeIcon className="h-4 w-4 text-rose-400" /> YouTube
                    </a>
                  )}
                  {social.twitter && (
                    <a
                      href={social.twitter}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-slate-200 hover:border-blue-500/40"
                    >
                      <TwitterIcon className="h-4 w-4" /> X / Twitter
                    </a>
                  )}
                  {social.linkedin && (
                    <a
                      href={social.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-slate-200 hover:border-blue-500/40"
                    >
                      <LinkedInIcon className="h-4 w-4 text-blue-400" /> LinkedIn
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Contact & Business Inquiry Form */}
            <div className="glass-panel rounded-3xl p-6 sm:p-8 lg:col-span-7">
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
                Send a Message or Business Inquiry
              </h2>
              <p className="mt-1.5 text-sm text-slate-400">
                All submissions are saved directly to PostgreSQL and tracked in
                the Brixon7 Admin Dashboard.
              </p>

              {sent ? (
                <div className="mt-8 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-8 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
                  <h3 className="mt-3 text-xl font-bold text-white">
                    Message Delivered!
                  </h3>
                  <p className="mt-1 text-sm text-slate-300">
                    Thanks for writing in. I&apos;ll get back to you via email
                    shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="mt-5 rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        Your Name *
                      </label>
                      <input
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full name"
                        className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        Email Address *
                      </label>
                      <input
                        required
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        Phone / WhatsApp (Optional)
                      </label>
                      <input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        Inquiry Category
                      </label>
                      <select
                        value={inquiryType}
                        onChange={(e) =>
                          setInquiryType(
                            e.target.value as
                              | "general"
                              | "business"
                              | "partnership"
                              | "support"
                          )
                        }
                        className="w-full rounded-xl border border-white/10 bg-[#0d0e16] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                      >
                        <option value="business">Business Inquiry</option>
                        <option value="general">General Message</option>
                        <option value="partnership">
                          Sponsorship / Partnership
                        </option>
                        <option value="support">Product / Order Support</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Subject *
                    </label>
                    <input
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Brief summary of your message"
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      Message *
                    </label>
                    <textarea
                      required
                      rows={5}
                      minLength={10}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Write your message here..."
                      className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={sending}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-3.5 text-sm font-semibold text-white shadow-xl shadow-violet-600/25 transition hover:brightness-110 disabled:opacity-60"
                  >
                    {sending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Send Message
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
