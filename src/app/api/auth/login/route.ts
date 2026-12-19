import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db, profiles, adminUsers } from "@/db";
import { createSession, verifyPassword } from "@/lib/auth";
import { checkRateLimit } from "@/lib/utils";
import { recordLoginEvent } from "@/lib/security";
import { normalizeAdminRole } from "@/lib/rbac";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const userAgent = req.headers.get("user-agent") || null;
    const rl = checkRateLimit(`login:${ip}`, 25, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait a minute." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const rows = await db
      .select({
        profile: profiles,
        admin: adminUsers,
      })
      .from(profiles)
      .leftJoin(
        adminUsers,
        and(eq(adminUsers.userId, profiles.id), eq(adminUsers.isActive, true))
      )
      .where(eq(profiles.email, email))
      .limit(1);

    if (!rows.length) {
      await recordLoginEvent({ email, status: "failed", ipAddress: ip, userAgent });
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const { profile, admin } = rows[0];
    const valid = await verifyPassword(parsed.data.password, profile.passwordHash);
    if (!valid) {
      await recordLoginEvent({
        userId: profile.id,
        email,
        status: "failed",
        ipAddress: ip,
        userAgent,
      });
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await createSession(profile.id, userAgent ?? undefined, ip);
    await recordLoginEvent({
      userId: profile.id,
      email,
      status: "success",
      ipAddress: ip,
      userAgent,
    });

    const isAdmin = profile.role === "admin" && Boolean(admin?.isActive);

    return NextResponse.json({
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.fullName,
        phone: profile.phone,
        avatarUrl: profile.avatarUrl,
        bio: profile.bio,
        company: profile.company,
        website: profile.website,
        role: profile.role,
        isAdmin,
        adminRole: isAdmin ? normalizeAdminRole(admin?.adminRole) : null,
        emailVerified: profile.emailVerified,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
