import React, { Suspense } from "react";
import type { Metadata } from "next";
import { asc, desc, eq } from "drizzle-orm";
import { db, youtubeVideos } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { getSiteConfig } from "@/lib/settings";
import { PublicShell } from "@/components/layout/PublicShell";
import { YouTubeHubClient } from "@/components/youtube/YouTubeHubClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "YouTube & Content Hub",
  description:
    "Watch Brixon7 tutorials on Next.js SaaS engineering, AI automation workflows, UI design, and creator business architecture.",
};

export default async function YouTubePage() {
  await ensureSeeded();
  const [config, videos] = await Promise.all([
    getSiteConfig(),
    db
      .select()
      .from(youtubeVideos)
      .where(eq(youtubeVideos.isPublished, true))
      .orderBy(
        desc(youtubeVideos.isFeatured),
        asc(youtubeVideos.sortOrder),
        desc(youtubeVideos.createdAt)
      ),
  ]);

  const categories = Array.from(new Set(videos.map((v) => v.category)));

  return (
    <PublicShell>
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense fallback={<div className="text-sm text-slate-400">Loading videos...</div>}>
            <YouTubeHubClient
              channel={config.youtube}
              videos={videos}
              categories={categories}
            />
          </Suspense>
        </div>
      </section>
    </PublicShell>
  );
}
