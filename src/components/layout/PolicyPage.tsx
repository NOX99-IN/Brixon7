import React from "react";
import { ShieldCheck } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";

export interface PolicySection {
  title: string;
  text: string;
}

interface PolicyPageProps {
  title: string;
  lastUpdated: string;
  intro: string[];
  sections: PolicySection[];
}

export function PolicyPage({ title, lastUpdated, intro, sections }: PolicyPageProps) {
  return (
    <PublicShell>
      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-600/10 px-3 py-1 text-xs font-semibold text-violet-200">
            <ShieldCheck className="h-3.5 w-3.5 text-violet-400" />
            Brixon7 · Kalinga Pixel
          </span>
          <h1 className="mt-4 font-[family-name:var(--font-space-grotesk)] text-4xl font-bold text-white sm:text-5xl">
            {title}
          </h1>
          <p className="mt-3 text-sm text-slate-500">Last updated: {lastUpdated}</p>

          <div className="glass-panel mt-10 rounded-3xl p-6 sm:p-8">
            {intro.map((paragraph) => (
              <p key={paragraph} className="mb-4 text-base leading-relaxed text-slate-300">
                {paragraph}
              </p>
            ))}
            <ol className="mt-6 space-y-5">
              {sections.map((section, index) => (
                <li key={section.title} className="text-sm leading-relaxed text-slate-400 sm:text-base">
                  <span className="font-semibold text-white">
                    {index + 1}. {section.title}:{" "}
                  </span>
                  {section.text}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
