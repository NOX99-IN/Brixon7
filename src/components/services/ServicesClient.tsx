"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  ArrowRight,
  Send,
  Loader2,
  Code2,
  Rocket,
  Palette,
  Cpu,
  Building2,
  TrendingUp,
  ExternalLink,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { formatINR } from "@/lib/utils";
import type { PortfolioExample } from "@/db/schema";

export interface ServiceItem {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  features: string[];
  startingPriceInr: number;
  priceLabel: string;
  deliveryTimeline: string;
  portfolioExamples: PortfolioExample[];
  icon: string;
}

function ServiceIcon({ name }: { name: string }) {
  switch (name) {
    case "rocket":
      return <Rocket className="h-5 w-5 text-blue-400" />;
    case "palette":
      return <Palette className="h-5 w-5 text-pink-400" />;
    case "cpu":
      return <Cpu className="h-5 w-5 text-cyan-400" />;
    case "building":
      return <Building2 className="h-5 w-5 text-indigo-400" />;
    case "trending-up":
      return <TrendingUp className="h-5 w-5 text-emerald-400" />;
    default:
      return <Code2 className="h-5 w-5 text-violet-400" />;
  }
}

const BUDGET_OPTIONS = [
  "₹15,000 – ₹30,000",
  "₹30,000 – ₹60,000",
  "₹60,000 – ₹1,20,000",
  "₹1,20,000+",
  "Custom / International ($1,500+)",
];

export function ServicesClient({ services }: { services: ServiceItem[] }) {
  const searchParams = useSearchParams();
  const { user, notify } = useApp();

  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [requiredService, setRequiredService] = useState(
    services[0]?.title || "Website Development"
  );
  const [projectBudget, setProjectBudget] = useState(BUDGET_OPTIONS[1]);
  const [projectDescription, setProjectDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const preselect = searchParams.get("select");
    if (preselect) {
      const match = services.find(
        (s) => s.title.toLowerCase() === preselect.toLowerCase()
      );
      if (match) {
        setRequiredService(match.title);
        setSelectedServiceId(match.id);
      } else {
        setRequiredService(preselect);
      }
    }
  }, [searchParams, services]);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.fullName);
      setEmail((prev) => prev || user.email);
      setPhone((prev) => prev || user.phone || "");
    }
  }, [user]);

  const handleSelectService = (s: ServiceItem) => {
    setRequiredService(s.title);
    setSelectedServiceId(s.id);
    const el = document.getElementById("inquiry");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedServiceId || null,
          customerName,
          email,
          phone,
          requiredService,
          projectBudget,
          projectDescription,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Could not submit inquiry", "error");
        return;
      }
      setSubmitted(true);
      setProjectDescription("");
      notify("Service inquiry saved! We will follow up shortly.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* Services Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {services.map((service) => (
          <div
            key={service.id}
            className="glass-panel glass-panel-hover flex flex-col rounded-3xl p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
                <ServiceIcon name={service.icon} />
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300">
                <Clock className="h-3.5 w-3.5 text-blue-400" />
                {service.deliveryTimeline}
              </span>
            </div>

            <h2 className="mt-5 font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
              {service.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {service.description}
            </p>

            <ul className="mt-5 flex-1 space-y-2.5 border-t border-white/[0.08] pt-5">
              {(service.features || []).map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-2 text-xs text-slate-300"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-400" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            {service.portfolioExamples && service.portfolioExamples.length > 0 && (
              <div className="mt-5 border-t border-white/[0.08] pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Portfolio Examples
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {service.portfolioExamples.map((ex, i) => (
                    <Link
                      key={i}
                      href={ex.url}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-300 hover:border-violet-500/40 hover:text-white"
                    >
                      {ex.title}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
              <div>
                <p className="text-[11px] text-slate-500">{service.priceLabel}</p>
                <p className="font-mono text-xl font-bold text-white">
                  {formatINR(service.startingPriceInr)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSelectService(service)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:brightness-110"
              >
                Get Started
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Service Inquiry Form */}
      <div id="inquiry" className="mt-20 scroll-mt-24">
        <div className="glass-panel mx-auto max-w-3xl rounded-3xl p-7 sm:p-10">
          <span className="text-xs font-semibold uppercase tracking-widest text-violet-400">
            Project Kickoff
          </span>
          <h2 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white sm:text-3xl">
            Submit a Service Inquiry
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Tell me about your goals, timeline, and budget. Every inquiry is
            stored in our database and reviewed directly inside the Brixon7
            studio dashboard.
          </p>

          {submitted ? (
            <div className="mt-8 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
              <h3 className="mt-3 font-[family-name:var(--font-space-grotesk)] text-xl font-bold text-white">
                Inquiry Received!
              </h3>
              <p className="mt-1 text-sm text-slate-300">
                Thank you for reaching out about{" "}
                <strong className="text-white">{requiredService}</strong>. I
                will respond within 12–24 hours with a tailored scope and quote.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-5 rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
              >
                Submit Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Customer Name *
                  </label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your full name"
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
                    placeholder="you@company.com"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Phone / WhatsApp *
                  </label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Required Service *
                  </label>
                  <select
                    value={requiredService}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRequiredService(val);
                      const match = services.find((s) => s.title === val);
                      setSelectedServiceId(match?.id || "");
                    }}
                    className="w-full rounded-xl border border-white/10 bg-[#0d0e16] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.title}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Project Budget *
                  </label>
                  <select
                    value={projectBudget}
                    onChange={(e) => setProjectBudget(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0d0e16] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  >
                    {BUDGET_OPTIONS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Project Description *
                </label>
                <textarea
                  required
                  rows={5}
                  minLength={15}
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  placeholder="Share your goals, key features, target launch date, or reference links..."
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-3.5 text-sm font-semibold text-white shadow-xl shadow-violet-600/25 transition hover:brightness-110 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Submit Project Inquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
