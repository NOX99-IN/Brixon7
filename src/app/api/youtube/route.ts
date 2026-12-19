import { NextRequest, NextResponse } from "next/server";
import { and, asc, desc, eq } from "drizzle-orm";
import { db, youtubeVideos } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { getSiteConfig } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category")?.trim() || "";

  const conditions = [eq(youtubeVideos.isPublished, true)];
  if (category && category !== "all") {
    conditions.push(eq(youtubeVideos.category, category));
  }

  const [videos, allVideos, config] = await Promise.all([
    db
      .select()
      .from(youtubeVideos)
      .where(and(...conditions))
      .orderBy(
        desc(youtubeVideos.isFeatured),
        asc(youtubeVideos.sortOrder),
        desc(youtubeVideos.createdAt)
      ),
    db
      .select({ category: youtubeVideos.category })
      .from(youtubeVideos)
      .where(eq(youtubeVideos.isPublished, true)),
    getSiteConfig(),
  ]);

  const categories = Array.from(new Set(allVideos.map((v) => v.category)));

  return NextResponse.json({
    channel: config.youtube,
    categories,
    videos,
    youtubeApiConfigured: Boolean(process.env.YOUTUBE_API_KEY),
  });
}
