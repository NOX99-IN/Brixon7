import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Target, Compass, Sparkles, CheckCircle2 } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { getSiteConfig } from "@/lib/settings";
import { ensureSeeded } from "@/db/seed";
import {
  GitHubIcon,
  YouTubeIcon,
  TwitterIcon,
  LinkedInIcon,
} from "@/components/ui/BrandIcons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About",
  description:
    "Discover the story, engineering journey, mission, vision, and technology stack behind Brixon7.",
};

export default async function AboutPage() {
  await ensureSeeded();
  const config = await getSiteConfig();
  const { about, social, brand } = config;

  return (
    <PublicShell>
      {/* Hero Intro */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-600/10 px-3.5 py-1 text-xs font-semibold text-violet-200">
                <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                About {brand.name}
              </span>
              <h1 className="mt-5 font-[family-name:var(--font-space-grotesk)] text-4xl font-bold leading-tight text-white sm:text-5xl">
                {about.headline}
              </h1>
              <p className="mt-6 text-base leading-relaxed text-slate-300">
                {about.intro}
              </p>

              <p className="mt-4 text-base leading-relaxed text-slate-300">
                Brixon7 is run by Biswaranjan Pradhan, based in Bhubaneswar,
                Odisha, India. Under Kalinga Pixel (@kalingapixel), we build
                websites and full-stack web apps for local businesses such
                as clinics, salons and gyms, with online booking and
                WhatsApp enquiry. A free demo design is offered before you
                decide. See our{" "}
                <Link href="/pricing" className="text-violet-300 hover:text-white">
                  pricing
                </Link>{" "}
                or{" "}
                <Link href="/contact" className="text-violet-300 hover:text-white">
                  contact us
                </Link>
                .
              </p>

              {/* Social Links */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                {social.github && (
                  <a
                    href={social.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:border-violet-500/40 hover:text-white"
                  >
                    <GitHubIcon className="h-4 w-4" />
                    GitHub
                  </a>
                )}
                {social.youtube && (
                  <a
                    href={social.youtube}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:border-rose-500/40 hover:text-white"
                  >
                    <YouTubeIcon className="h-4 w-4 text-rose-400" />
                    YouTube
                  </a>
                )}
                {social.twitter && (
                  <a
                    href={social.twitter}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:border-blue-500/40 hover:text-white"
                  >
                    <TwitterIcon className="h-4 w-4" />
                    X / Twitter
                  </a>
                )}
                {social.linkedin && (
                  <a
                    href={social.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:border-blue-500/40 hover:text-white"
                  >
                    <LinkedInIcon className="h-4 w-4 text-blue-400" />
                    LinkedIn
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="glass-panel relative overflow-hidden rounded-3xl p-3">
                <img
                  src={about.portraitUrl || "/images/founder-portrait.png"}
                  alt={`${brand.name} Founder`}
                  className="aspect-[4/5] w-full rounded-2xl object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="border-t border-white/[0.06] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="glass-panel rounded-3xl p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-500/30 bg-violet-600/15">
                <Target className="h-6 w-6 text-violet-400" />
              </div>
              <h2 className="mt-5 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
                Mission
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                {about.mission}
              </p>
            </div>
            <div className="glass-panel rounded-3xl p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-500/30 bg-blue-600/15">
                <Compass className="h-6 w-6 text-blue-400" />
              </div>
              <h2 className="mt-5 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
                Vision
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                {about.vision}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* My Journey Timeline */}
      <section className="border-t border-white/[0.06] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-semibold uppercase tracking-widest text-violet-400">
            Timeline
          </span>
          <h2 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-bold text-white">
            My Journey
          </h2>

          <div className="mt-10 space-y-5">
            {about.journey.map((step, i) => (
              <div
                key={`${step.year}-${i}`}
                className="glass-panel grid gap-4 rounded-2xl p-6 md:grid-cols-12 md:items-center"
              >
                <div className="md:col-span-3">
                  <span className="font-mono text-2xl font-bold text-violet-400">
                    {step.year}
                  </span>
                  <p className="mt-1 text-xs font-medium text-slate-400">
                    {step.role}
                  </p>
                </div>
                <div className="md:col-span-9">
                  <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Skills & Expertise */}
      <section className="border-t border-white/[0.06] bg-white/[0.015] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-semibold uppercase tracking-widest text-blue-400">
            Capabilities
          </span>
          <h2 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-bold text-white">
            Skills & Expertise
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {about.skills.map((group) => (
              <div key={group.category} className="glass-panel rounded-2xl p-6">
                <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-white">
                  {group.category}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {group.items.map((skill) => (
                    <li
                      key={skill}
                      className="flex items-center gap-2.5 text-sm text-slate-300"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-400" />
                      {skill}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-12">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
              Technologies I Use Daily
            </h3>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {about.technologies.map((t) => (
                <span
                  key={t}
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 font-mono text-xs text-slate-200"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-14 flex flex-wrap gap-4">
            <Link
              href="/applications"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3 text-sm font-semibold text-white"
            >
              Explore My Applications
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3 text-sm font-semibold text-white hover:bg-white/[0.08]"
            >
              Work Together
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
