import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { db, services } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { sanitizeText, slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin("services");
    const rows = await db
      .select()
      .from(services)
      .orderBy(asc(services.sortOrder), asc(services.createdAt));
    return NextResponse.json({ services: rows });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

const serviceSchema = z.object({
  title: z.string().min(2).max(160),
  shortDescription: z.string().min(5).max(400),
  description: z.string().min(10).max(5000),
  features: z.array(z.string()).default([]),
  startingPriceInr: z.number().int().min(0).max(50_000_000),
  priceLabel: z.string().max(60).default("Starting at"),
  deliveryTimeline: z.string().min(2).max(80),
  coverImageUrl: z.string().max(600).optional().nullable(),
  category: z.string().max(80).optional().default("Development"),
  icon: z.string().max(40).default("code"),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  try {
    await requireAdmin("services");
    const body = await req.json();
    const parsed = serviceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid service data" },
        { status: 400 }
      );
    }

    const baseSlug = slugify(parsed.data.title);
    const exists = await db
      .select({ id: services.id })
      .from(services)
      .where(eq(services.slug, baseSlug))
      .limit(1);
    const finalSlug = exists.length ? `${baseSlug}-${Date.now().toString().slice(-3)}` : baseSlug;

    const [created] = await db
      .insert(services)
      .values({
        title: sanitizeText(parsed.data.title, 160),
        slug: finalSlug,
        shortDescription: sanitizeText(parsed.data.shortDescription, 400),
        description: sanitizeText(parsed.data.description, 5000),
        features: parsed.data.features.map((f) => sanitizeText(f, 200)).filter(Boolean),
        startingPriceInr: parsed.data.startingPriceInr,
        priceLabel: sanitizeText(parsed.data.priceLabel, 60),
        deliveryTimeline: sanitizeText(parsed.data.deliveryTimeline, 80),
        coverImageUrl: parsed.data.coverImageUrl?.trim() || null,
        category: sanitizeText(parsed.data.category, 80) || "Development",
        icon: parsed.data.icon,
        isFeatured: parsed.data.isFeatured,
        isPublished: parsed.data.isPublished,
      })
      .returning();

    return NextResponse.json({ service: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to create service" }, { status: 500 });
  }
}
