import React from "react";
import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import {
  ArrowRight,
  Layers,
  Package,
  Cpu,
  Play,
  Sparkles,
  CheckCircle2,
  Code2,
  Clock,
  ExternalLink,
} from "lucide-react";
import {
  db,
  projects,
  projectCategories,
  products,
  productCategories,
  services,
  youtubeVideos,
} from "@/db";
import { ensureSeeded } from "@/db/seed";
import { getSiteConfig } from "@/lib/settings";
import { PublicShell } from "@/components/layout/PublicShell";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { ProductCard } from "@/components/marketplace/ProductCard";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

function BuildIcon({ name }: { name: string }) {
  switch (name) {
    case "package":
      return <Package className="h-5 w-5 text-blue-400" />;
    case "cpu":
      return <Cpu className="h-5 w-5 text-cyan-400" />;
    case "play":
      return <Play className="h-5 w-5 text-rose-400" />;
    default:
      return <Layers className="h-5 w-5 text-violet-400" />;
  }
}

export default async function HomePage() {
  await ensureSeeded();

  const [config, featuredProjects, featuredProducts, featuredServices, latestVideos] =
    await Promise.all([
      getSiteConfig(),
      db
        .select({ project: projects, category: projectCategories })
        .from(projects)
        .leftJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
        .where(eq(projects.isPublished, true))
        .orderBy(desc(projects.isFeatured), asc(projects.sortOrder), desc(projects.createdAt))
        .limit(3),
      db
        .select({ product: products, category: productCategories })
        .from(products)
        .leftJoin(productCategories, eq(products.categoryId, productCategories.id))
        .where(eq(products.isPublished, true))
        .orderBy(desc(products.isFeatured), desc(products.createdAt))
        .limit(4),
      db
        .select()
        .from(services)
        .where(eq(services.isPublished, true))
        .orderBy(desc(services.isFeatured), asc(services.sortOrder))
        .limit(6),
      db
        .select()
        .from(youtubeVideos)
        .where(eq(youtubeVideos.isPublished, true))
        .orderBy(desc(youtubeVideos.isFeatured), asc(youtubeVideos.sortOrder))
        .limit(3),
    ]);

  const flagshipProject = featuredProjects[0]?.project ?? null;

  return (
    <PublicShell>
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden pb-24 pt-16 sm:pt-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-600/10 px-3.5 py-1.5 text-xs font-medium text-violet-200">
                <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                {config.homepage.heroBadge}
              </div>

              <h1 className="mt-6 font-[family-name:var(--font-space-grotesk)] text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                {config.homepage.heroHeadline}{" "}
                <span className="text-gradient-electric">
                  {config.homepage.heroHighlight}
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
                {config.homepage.heroSubheadline}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/applications"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-violet-600/25 transition hover:brightness-110"
                >
                  {config.homepage.primaryCtaText}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/marketplace"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition hover:border-violet-500/40 hover:bg-white/[0.08]"
                >
                  {config.homepage.secondaryCtaText}
                </Link>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/[0.08] pt-6 text-xs text-slate-400">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Production SaaS Apps
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-violet-400" />
                  Instant Digital Downloads
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-400" />
                  Razorpay UPI & Card Verified
                </span>
              </div>
            </div>

            {/* Right Featured Project Preview */}
            <div className="lg:col-span-6">
              <div className="relative">
                <div className="animate-pulse-slow absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-r from-violet-600/25 via-indigo-500/20 to-blue-500/25 blur-2xl" />
                <div className="glass-panel overflow-hidden rounded-3xl p-2.5 shadow-2xl">
                  <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-[#090a10]">
                    <img
                      src={flagshipProject?.thumbnailUrl || "/images/hero-ecosystem.png"}
                      alt={flagshipProject?.title || config.homepage.featuredPreviewTitle}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/20 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4 rounded-2xl border border-white/10 bg-black/65 p-4 backdrop-blur-xl">
                      <div>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-violet-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          Featured Ecosystem Build
                        </span>
                        <h2 className="mt-0.5 font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
                          {flagshipProject?.title || config.homepage.featuredPreviewTitle}
                        </h2>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">
                          {flagshipProject?.shortDescription ||
                            config.homepage.featuredPreviewSubtitle}
                        </p>
                      </div>
                      <Link
                        href={
                          flagshipProject
                            ? `/applications/${flagshipProject.slug}`
                            : "/applications"
                        }
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-black transition hover:bg-violet-200"
                        aria-label="Inspect featured project"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ABOUT ME + WHAT I BUILD */}
      <section className="border-t border-white/[0.06] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="glass-panel flex h-full flex-col justify-between overflow-hidden rounded-3xl p-7">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-widest text-violet-400">
                    About {config.brand.name}
                  </span>
                  <h2 className="mt-3 font-[family-name:var(--font-space-grotesk)] text-3xl font-bold text-white">
                    {config.homepage.aboutHeading}
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-slate-400">
                    {config.homepage.aboutSummary}
                  </p>
                </div>
                <div className="mt-8 flex items-center gap-4 border-t border-white/10 pt-6">
                  <img
                    src={config.about.portraitUrl || "/images/founder-portrait.png"}
                    alt="Brixon7 Founder"
                    className="h-14 w-14 rounded-2xl border border-white/15 object-cover"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-white">
                      Founder & Architect
                    </p>
                    <p className="text-xs text-slate-400">
                      Full-Stack Systems · Product Design · AI
                    </p>
                  </div>
                  <Link
                    href="/about"
                    className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-white transition hover:border-violet-500/50 hover:bg-violet-600/15"
                  >
                    Full Story
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="mb-5">
                <span className="text-xs font-semibold uppercase tracking-widest text-blue-400">
                  What I Build
                </span>
                <h2 className="mt-1 font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
                  Four Pillars of the Digital Ecosystem
                </h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {config.homepage.whatIBuild.map((item) => (
                  <div
                    key={item.title}
                    className="glass-panel glass-panel-hover rounded-2xl p-6"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
                      <BuildIcon name={item.icon} />
                    </div>
                    <h3 className="mt-4 font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. FEATURED APPLICATIONS */}
      <section className="border-t border-white/[0.06] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-violet-400">
                Application Showcase
              </span>
              <h2 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-bold text-white">
                Featured Applications & Systems
              </h2>
            </div>
            <Link
              href="/applications"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet-300 transition hover:text-white"
            >
              View All Applications
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredProjects.map((row) => (
              <ProjectCard
                key={row.project.id}
                project={{
                  ...row.project,
                  category: row.category,
                }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 4. FEATURED DIGITAL PRODUCTS */}
      <section className="border-t border-white/[0.06] bg-white/[0.015] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-blue-400">
                Digital Marketplace
              </span>
              <h2 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-bold text-white">
                Templates, UI Kits & Engineering Assets
              </h2>
            </div>
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-300 transition hover:text-white"
            >
              Explore Full Marketplace
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((row) => (
              <ProductCard
                key={row.product.id}
                product={{
                  ...row.product,
                  category: row.category,
                }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 5. PROFESSIONAL SERVICES */}
      <section className="border-t border-white/[0.06] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-violet-400">
                Professional Services
              </span>
              <h2 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-bold text-white">
                Bespoke Engineering & Design Studio
              </h2>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet-300 transition hover:text-white"
            >
              Compare All Services & Inquire
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredServices.map((service) => (
              <div
                key={service.id}
                className="glass-panel glass-panel-hover flex flex-col rounded-2xl p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-600/15 text-violet-300">
                    <Code2 className="h-5 w-5" />
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-slate-300">
                    <Clock className="h-3 w-3 text-blue-400" />
                    {service.deliveryTimeline}
                  </span>
                </div>

                <h3 className="mt-5 font-[family-name:var(--font-space-grotesk)] text-lg font-semibold text-white">
                  {service.title}
                </h3>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-400">
                  {service.shortDescription}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4">
                  <div>
                    <p className="text-[11px] text-slate-500">{service.priceLabel}</p>
                    <p className="font-mono text-base font-bold text-white">
                      {formatINR(service.startingPriceInr)}
                    </p>
                  </div>
                  <Link
                    href={`/services?select=${encodeURIComponent(service.title)}#inquiry`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-600/15 px-4 py-2 text-xs font-semibold text-violet-200 transition hover:bg-violet-600/30"
                  >
                    Get Started
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. LATEST YOUTUBE VIDEOS */}
      <section className="border-t border-white/[0.06] bg-white/[0.015] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-rose-400">
                Creator Hub
              </span>
              <h2 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-bold text-white">
                Latest from YouTube
              </h2>
            </div>
            <Link
              href="/youtube"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-300 transition hover:text-white"
            >
              Open Content Hub
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {latestVideos.map((vid) => (
              <Link
                key={vid.id}
                href={`/youtube?play=${encodeURIComponent(vid.videoId)}`}
                className="glass-panel glass-panel-hover group overflow-hidden rounded-2xl"
              >
                <div className="relative aspect-video overflow-hidden bg-black">
                  <img
                    src={vid.thumbnailUrl}
                    alt={vid.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/35 transition group-hover:bg-black/20">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-black shadow-xl transition group-hover:scale-110">
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    </div>
                  </div>
                  <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/80 px-2 py-0.5 font-mono text-[11px] text-white">
                    {vid.duration}
                  </span>
                </div>
                <div className="p-5">
                  <span className="text-[11px] font-medium text-violet-300">
                    {vid.category}
                  </span>
                  <h3 className="mt-1.5 line-clamp-2 font-[family-name:var(--font-space-grotesk)] text-base font-semibold text-white group-hover:text-violet-300">
                    {vid.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. TECHNOLOGIES & TOOLS */}
      <section className="border-t border-white/[0.06] py-16">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            Technologies & Production Stack
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {config.homepage.technologies.map((tech) => (
              <span
                key={tech}
                className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-2 font-mono text-xs font-medium text-slate-300 transition hover:border-violet-500/40 hover:text-white"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 8. CONTACT CTA */}
      <section className="py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-violet-500/30 bg-gradient-to-br from-violet-950/60 via-[#0d0e17] to-blue-950/50 p-10 text-center sm:p-14">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl" />
            <h2 className="relative font-[family-name:var(--font-space-grotesk)] text-3xl font-bold text-white sm:text-4xl">
              {config.homepage.ctaTitle}
            </h2>
            <p className="relative mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {config.homepage.ctaDescription}
            </p>
            <div className="relative mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/services#inquiry"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-black transition hover:bg-violet-100"
              >
                Start a Project Inquiry
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/[0.12]"
              >
                Contact Brixon7
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
