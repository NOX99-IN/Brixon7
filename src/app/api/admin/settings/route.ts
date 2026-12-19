import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  getSiteConfig,
  upsertSiteSetting,
  type SiteConfig,
} from "@/lib/settings";
import { getRazorpayConfigStatus } from "@/lib/razorpay";
import { getEmailConfigStatus } from "@/lib/email";
import { getSupabaseIntegrationStatus } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const ALLOWED_KEYS: (keyof SiteConfig)[] = [
  "brand",
  "homepage",
  "about",
  "contact",
  "youtube",
  "social",
  "seo",
  "footer",
  "navigation",
];

export async function GET() {
  try {
    await requireAdmin("settings");
    const config = await getSiteConfig();
    const razorpay = getRazorpayConfigStatus();
    const email = getEmailConfigStatus();
    const supabaseStatus = getSupabaseIntegrationStatus();

    return NextResponse.json({
      config,
      integrations: {
        razorpay,
        email,
        youtubeDataApi: {
          isConfigured: Boolean(process.env.YOUTUBE_API_KEY),
          envVar: "YOUTUBE_API_KEY",
        },
        supabase: {
          ...supabaseStatus,
          envVars: [
            "DATABASE_URL",
            "NEXT_PUBLIC_SUPABASE_URL",
            "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
            "SUPABASE_SECRET_KEY",
          ],
          note: supabaseStatus.isSupabaseDatabase
            ? "Connected to Supabase PostgreSQL via Drizzle ORM with RLS policies in supabase/rls-policies.sql."
            : "Drizzle ORM active; set DATABASE_URL to your Supabase PostgreSQL pooler URI and configure Supabase API keys.",
        },
      },
    });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await requireAdmin("settings");
    const body = await req.json();
    const { key, value } = body as { key: keyof SiteConfig; value: unknown };

    if (!key || !ALLOWED_KEYS.includes(key) || typeof value !== "object" || value === null) {
      return NextResponse.json(
        { error: "Invalid settings section key or value" },
        { status: 400 }
      );
    }

    await upsertSiteSetting(key, value, admin.id);
    const updated = await getSiteConfig();

    return NextResponse.json({
      ok: true,
      config: updated,
      message: `${key.charAt(0).toUpperCase() + key.slice(1)} settings saved to PostgreSQL.`,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
