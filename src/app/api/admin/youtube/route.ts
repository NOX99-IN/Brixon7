import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { asc, desc, eq } from "drizzle-orm";
import { db, youtubeVideos } from "@/db";
import { requireAdmin } from "@/lib/auth";
import {
  extractYouTubeVideoId,
  getYouTubeThumbnail,
  sanitizeText,
} from "@/lib/utils";
import { getSiteConfig } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin("youtube");
    const videos = await db
      .select()
      .from(youtubeVideos)
      .orderBy(
        desc(youtubeVideos.isFeatured),
        asc(youtubeVideos.sortOrder),
        desc(youtubeVideos.createdAt)
      );

    return NextResponse.json({
      videos,
      youtubeApiConfigured: Boolean(process.env.YOUTUBE_API_KEY),
    });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

const addVideoSchema = z.object({
  title: z.string().min(2).max(200),
  youtubeUrl: z.string().min(5).max(500),
  thumbnailUrl: z.string().max(600).optional(),
  description: z.string().max(3000).optional().default(""),
  category: z.string().min(2).max(80).default("SaaS Architecture"),
  duration: z.string().max(20).optional().default("12:00"),
  publishedDate: z.string().max(30).optional(),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  try {
    await requireAdmin("youtube");
    const body = await req.json();

    // Optional YouTube Data API v3 sync when configured
    if (body?.action === "sync_youtube_api") {
      const apiKey = process.env.YOUTUBE_API_KEY?.trim();
      const config = await getSiteConfig();
      const channelId = (body.channelId || config.youtube.channelId || "").trim();

      if (!apiKey || !channelId) {
        return NextResponse.json(
          {
            error:
              "YouTube Data API sync requires YOUTUBE_API_KEY in environment variables and a Channel ID in Admin Settings.",
          },
          { status: 400 }
        );
      }

      const apiUrl = `https://www.googleapis.com/youtube/v3/search?key=${encodeURIComponent(
        apiKey
      )}&channelId=${encodeURIComponent(channelId)}&part=snippet,id&order=date&maxResults=8&type=video`;
      const res = await fetch(apiUrl);
      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          { error: data?.error?.message || "YouTube API request failed" },
          { status: 400 }
        );
      }

      let imported = 0;
      for (const item of data.items ?? []) {
        const vidId = item?.id?.videoId;
        if (!vidId) continue;
        const exists = await db
          .select({ id: youtubeVideos.id })
          .from(youtubeVideos)
          .where(eq(youtubeVideos.videoId, vidId))
          .limit(1);
        if (exists.length) continue;

        await db.insert(youtubeVideos).values({
          title: sanitizeText(item.snippet?.title || "Untitled Video", 200),
          youtubeUrl: `https://www.youtube.com/watch?v=${vidId}`,
          videoId: vidId,
          thumbnailUrl:
            item.snippet?.thumbnails?.high?.url || getYouTubeThumbnail(vidId),
          description: sanitizeText(item.snippet?.description || "", 3000),
          category: "Latest Uploads",
          duration: "Video",
          publishedDate: item.snippet?.publishedAt?.slice(0, 10) || null,
          isFeatured: false,
          isPublished: true,
        });
        imported += 1;
      }

      return NextResponse.json({
        ok: true,
        imported,
        message: `Synced ${imported} new videos from YouTube Data API.`,
      });
    }

    const parsed = addVideoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid video data" },
        { status: 400 }
      );
    }

    const videoId = extractYouTubeVideoId(parsed.data.youtubeUrl);
    if (!videoId) {
      return NextResponse.json(
        { error: "Please enter a valid YouTube video URL or 11-character video ID." },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(youtubeVideos)
      .values({
        title: sanitizeText(parsed.data.title, 200),
        youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
        videoId,
        thumbnailUrl: parsed.data.thumbnailUrl?.trim() || getYouTubeThumbnail(videoId),
        description: sanitizeText(parsed.data.description, 3000),
        category: sanitizeText(parsed.data.category, 80),
        duration: sanitizeText(parsed.data.duration, 20),
        publishedDate:
          parsed.data.publishedDate || new Date().toISOString().slice(0, 10),
        isFeatured: parsed.data.isFeatured,
        isPublished: parsed.data.isPublished,
      })
      .returning();

    return NextResponse.json({ video: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to add video" }, { status: 500 });
  }
}
