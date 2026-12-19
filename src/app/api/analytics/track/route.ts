import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db, pageViews } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/utils";

export const dynamic = "force-dynamic";

const trackSchema = z.object({
  path: z.string().min(1).max(300),
  visitorId: z.string().min(8).max(80),
  referrer: z.string().max(300).optional().nullable(),
});

// First-party page view collection for real admin analytics.
export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`track:${ip}`, 120, 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    const body = await req.json();
    const parsed = trackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const path = parsed.data.path.split("?")[0].slice(0, 300);
    if (
      path.startsWith("/admin") ||
      path.startsWith("/api") ||
      path.startsWith("/_next") ||
      path.includes(".")
    ) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const user = await getCurrentUser();

    await db.insert(pageViews).values({
      path,
      visitorId: parsed.data.visitorId.slice(0, 80),
      referrer: parsed.data.referrer?.slice(0, 300) || null,
      userId: user?.id ?? null,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Analytics track error:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
