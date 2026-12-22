"use client";

import React from "react";
import Link from "next/link";
import {
  Sparkles,
  Mail,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import {
  GitHubIcon,
  YouTubeIcon,
  LinkedInIcon,
  TwitterIcon,
} from "@/components/ui/BrandIcons";
import { useApp } from "@/components/providers/AppProvider";

export function Footer() {
  const { siteConfig } = useApp();
  const year = new Date().getFullYear();

  return (
    <footer className="relative border-t border-white/[0.08] bg-[#06070a]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-500 p-[1px]">
                <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#0a0b10]">
                  <Sparkles className="h-4 w-4 text-violet-400" />
                </div>
              </div>
              <span className="font-[family-name:var(--font-space-grotesk)] text-xl font-bold tracking-tight text-white">
                {siteConfig.brand.name}
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              {siteConfig.footer.description}
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
              Brixon7 is the portfolio of Biswaranjan Pradhan, based in
              Bhubaneswar, Odisha, India. Website and online booking services
              for clinics, salons and gyms are offered under Kalinga Pixel
              (@kalingapixel).
            </p>
            <div className="mt-6 flex items-center gap-3">
              {siteConfig.social.github && (
                <a
                  href={siteConfig.social.github}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 transition hover:border-violet-500/40 hover:text-white"
                  aria-label="GitHub"
                >
                  <GitHubIcon className="h-4 w-4" />
                </a>
              )}
              {siteConfig.social.youtube && (
                <a
                  href={siteConfig.social.youtube}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 transition hover:border-red-500/40 hover:text-red-400"
                  aria-label="YouTube"
                >
                  <YouTubeIcon className="h-4 w-4" />
                </a>
              )}
              {siteConfig.social.twitter && (
                <a
                  href={siteConfig.social.twitter}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 transition hover:border-blue-500/40 hover:text-white"
                  aria-label="Twitter / X"
                >
                  <TwitterIcon className="h-4 w-4" />
                </a>
              )}
              {siteConfig.social.linkedin && (
                <a
                  href={siteConfig.social.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 transition hover:border-blue-500/40 hover:text-blue-400"
                  aria-label="LinkedIn"
                >
                  <LinkedInIcon className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>

          {/* Ecosystem */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Ecosystem
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/about" className="transition hover:text-white">
                  About Me
                </Link>
              </li>
              <li>
                <Link href="/applications" className="transition hover:text-white">
                  Applications
                </Link>
              </li>
              <li>
                <Link href="/marketplace" className="transition hover:text-white">
                  Marketplace
                </Link>
              </li>
              <li>
                <Link href="/services" className="transition hover:text-white">
                  Services
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="transition hover:text-white">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/youtube" className="transition hover:text-white">
                  YouTube Hub
                </Link>
              </li>
            </ul>
          </div>

          {/* Account & Commerce */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Customer Portal
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/dashboard" className="transition hover:text-white">
                  Customer Dashboard
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="transition hover:text-white">
                  Cart & Checkout
                </Link>
              </li>
              <li>
                <Link href="/auth/login" className="transition hover:text-white">
                  Sign In / Register
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition hover:text-white">
                  Contact & Business Inquiry
                </Link>
              </li>
            </ul>
          </div>

          {/* Direct Contact */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Connect
            </h3>
            <div className="mt-4 space-y-3 text-sm text-slate-400">
              <a
                href={`mailto:${siteConfig.contact.businessEmail}`}
                className="flex items-center gap-2 text-slate-300 transition hover:text-violet-300"
              >
                <Mail className="h-4 w-4 text-violet-400" />
                {siteConfig.contact.businessEmail}
              </a>
              <p className="text-xs text-slate-500">{siteConfig.contact.location}</p>
              <p className="text-xs text-emerald-400/90">
                {siteConfig.contact.availability}
              </p>
              <Link
                href="/admin"
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-violet-500/40 hover:text-white"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-violet-400" />
                Admin Dashboard
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/[0.07] pt-8 text-xs text-slate-500 sm:flex-row">
          <p>
            © {year} {siteConfig.brand.name}. {siteConfig.footer.copyright}
          </p>
          <nav
            aria-label="Legal"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
          >
            <Link href="/terms" className="transition hover:text-white">
              Terms and Conditions
            </Link>
            <Link href="/privacy" className="transition hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/refund-policy" className="transition hover:text-white">
              Refund and Cancellation Policy
            </Link>
            <Link href="/shipping-policy" className="transition hover:text-white">
              Shipping Policy
            </Link>
          </nav>
          <p>
            {siteConfig.footer.badgeText}
          </p>
        </div>
      </div>
    </footer>
  );
}
