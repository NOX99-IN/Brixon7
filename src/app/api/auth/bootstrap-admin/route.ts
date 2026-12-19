import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, profiles, adminUsers } from "@/db";
import { createSession, hasAnyAdmin, hashPassword } from "@/lib/auth";
import { sanitizeText } from "@/lib/utils";
import { recordLoginEvent } from "@/lib/security";

const bootstrapSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().email("Valid email required").max(160),
  password: z.string().min(8, "Admin password must be at least 8 characters").max(100),
});

// Allows initializing the very first platform administrator ONLY when zero active admins exist.
export async function POST(req: NextRequest) {
  try {
    const alreadyExists = await hasAnyAdmin();
    if (alreadyExists) {
      return NextResponse.json(
        { error: "An administrator account is already initialized. Please sign in." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = bootstrapSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid admin details" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const fullName = sanitizeText(parsed.data.fullName, 100);
    const passwordHash = await hashPassword(parsed.data.password);

    const existing = await db
      .select()
      .from(profiles)
      .where(eq(profiles.email, email))
      .limit(1);

    let userId: string;
    if (existing.length > 0) {
      userId = existing[0].id;
      await db
        .update(profiles)
        .set({
          fullName,
          passwordHash,
          role: "admin",
          emailVerified: true,
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, userId));
    } else {
      const [inserted] = await db
        .insert(profiles)
        .values({
          email,
          fullName,
          passwordHash,
          role: "admin",
          emailVerified: true,
        })
        .returning();
      userId = inserted.id;
    }

    await db.insert(adminUsers).values({
      userId,
      adminRole: "super_admin",
      permissions: ["*"],
      isActive: true,
    });

    await createSession(userId, req.headers.get("user-agent") ?? undefined);
    await recordLoginEvent({
      userId,
      email,
      status: "success",
      ipAddress: req.headers.get("x-forwarded-for") || "local",
      userAgent: req.headers.get("user-agent") || null,
    });

    return NextResponse.json(
      {
        ok: true,
        message: "Super Admin initialized successfully.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Bootstrap admin error:", err);
    return NextResponse.json(
      { error: "Failed to initialize administrator" },
      { status: 500 }
    );
  }
}
