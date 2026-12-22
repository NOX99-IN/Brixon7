import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { CheckCircle2, Sparkles } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Website packages by Brixon7 / Kalinga Pixel for clinics, salons and gyms. India pricing in INR and international pricing in USD. Free demo design.",
};

const packages = [
  {
    name: "Basic",
    india: "₹7,000",
    international: "$100",
    features: [
      "Professional website (4–5 pages)",
      "Services, reviews and contact sections",
      "Google Map location",
      "WhatsApp enquiry button",
      "Mobile-friendly design",
    ],
  },
  {
    name: "Premium",
    india: "₹15,000",
    international: "$249",
    features: [
      "Everything in Basic",
      "Online appointment / booking enquiry",
      "Service price list",
      "Doctor / staff profiles",
      "Basic Google SEO setup",
    ],
  },
  {
    name: "Business",
    india: "₹25,000",
    international: "$350",
    features: [
      "Everything in Premium",
      "Booking management / admin dashboard",
      "Customer enquiry tracking",
    ],
  },
];

export default function PricingPage() {
  return (
    <PublicShell>
      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-600/10 px-3 py-1 text-xs font-semibold text-violet-200">
              <Sparkles className="h-3.5 w-3.5 text-violet-400" />
              Brixon7 · Kalinga Pixel
            </span>
            <h1 className="mt-4 font-[family-name:var(--font-space-grotesk)] text-4xl font-bold text-white sm:text-5xl">
              Pricing
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-400">
              Website packages for local businesses such as clinics, salons
              and gyms, by Biswaranjan Pradhan (Bhubaneswar, Odisha, India).
              A free demo design is offered before you decide. The final
              quote depends on your exact requirements.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {packages.map((pkg) => (
              <div key={pkg.name} className="glass-panel rounded-3xl p-8">
                <h2 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-bold text-white">
                  {pkg.name}
                </h2>
                <p className="mt-4 text-sm text-slate-400">
                  India:{" "}
                  <span className="text-xl font-bold text-white">
                    {pkg.india}
                  </span>
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  International:{" "}
                  <span className="text-xl font-bold text-white">
                    {pkg.international}
                  </span>
                </p>
                <ul className="mt-6 space-y-3 text-sm text-slate-300">
                  {pkg.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p className="mt-10 max-w-2xl text-sm leading-relaxed text-slate-400">
            Prices above are starting package prices for the scope listed.
            The final quote depends on your requirements and will be
            confirmed with you before work begins. To ask for a free demo
            design or a quote, email{" "}
            <a
              href="mailto:biswaranjanpradhanbiswa86@gmail.com"
              className="text-violet-300 hover:text-white"
            >
              biswaranjanpradhanbiswa86@gmail.com
            </a>{" "}
            or message on WhatsApp at{" "}
            <a
              href="https://wa.me/919124236518"
              target="_blank"
              rel="noreferrer"
              className="text-violet-300 hover:text-white"
            >
              +91 91242 36518
            </a>
            . You can also use the{" "}
            <Link href="/contact" className="text-violet-300 hover:text-white">
              contact page
            </Link>
            .
          </p>
        </div>
      </section>
    </PublicShell>
  );
}
