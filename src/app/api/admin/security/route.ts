import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { cookies } from "next/headers";
import { and, desc, eq, gt, ne } from "drizzle-orm";
import { db, authSessions, loginLogs, profiles } from "@/db";
import {
  SESSION_COOKIE_NAME,
  hashPassword,
  hashToken,
  requireAdmin,
  verifyPassword,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

async function currentTokenHash(): Promise<string | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE_NAME)?.value;
  return raw ? hashToken(raw) : null;
}

export async function GET() {
  try {
    const admin = await requireAdmin("security");
    const tokenHash = await currentTokenHash();
    const now = new Date();

    const [sessions, logs, profile] = await Promise.all([
      db
        .select()
        .from(authSessions)
        .where(and(eq(authSessions.userId, admin.id), gt(authSessions.expiresAt, now)))
        .orderBy(desc(authSessions.createdAt)),
      db
        .select()
        .from(loginLogs)
        .where(eq(loginLogs.userId, admin.id))
        .orderBy(desc(loginLogs.createdAt))
        .limit(30),
      db
        .select({
          id: profiles.id,
          email: profiles.email,
          fullName: profiles.fullName,
          role: profiles.role,
          createdAt: profiles.createdAt,
          emailVerified: profiles.emailVerified,
        })
        .from(profiles)
        .where(eq(profiles.id, admin.id))
        .limit(1),
    ]);

    return NextResponse.json({
      admin: {
        ...(profile[0] || {}),
        adminRole: admin.adminRole,
      },
      sessions: sessions.map((s) => ({
        id: s.id,
        userAgent: s.userAgent,
        ipAddress: s.ipAddress,
        createdAt: s.createdAt,
        expiresAt: s.expiresAt,
        isCurrent: tokenHash !== null && s.tokenHash === tokenHash,
      })),
      loginLogs: logs,
    });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters").max(100),
});

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin("security");
    const parsed = passwordSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid password data" },
        { status: 400 }
      );
    }

    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, admin.id))
      .limit(1);
    if (!profile) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    const valid = await verifyPassword(parsed.data.currentPassword, profile.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.newPassword);
    await db
      .update(profiles)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(profiles.id, admin.id));

    // Revoke every other session for this administrator.
    const tokenHash = await currentTokenHash();
    if (tokenHash) {
      await db
        .delete(authSessions)
        .where(
          and(eq(authSessions.userId, admin.id), ne(authSessions.tokenHash, tokenHash))
        );
    }

    return NextResponse.json({
      ok: true,
      message: "Password updated. All other admin sessions were signed out.",
    });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to change password" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin("security");
    const body = await req.json();
    const tokenHash = await currentTokenHash();

    if (body?.action === "revoke_session" && typeof body.sessionId === "string") {
      const [session] = await db
        .select()
        .from(authSessions)
        .where(
          and(eq(authSessions.id, body.sessionId), eq(authSessions.userId, admin.id))
        )
        .limit(1);
      if (!session) {
        return NextResponse.json({ error: "Session not found" }, { status: 404 });
      }
      if (tokenHash && session.tokenHash === tokenHash) {
        return NextResponse.json(
          { error: "Use Sign Out to end your current session." },
          { status: 400 }
        );
      }
      await db.delete(authSessions).where(eq(authSessions.id, session.id));
      return NextResponse.json({ ok: true, message: "Session revoked." });
    }

    if (body?.action === "revoke_others") {
      if (tokenHash) {
        await db
          .delete(authSessions)
          .where(
            and(eq(authSessions.userId, admin.id), ne(authSessions.tokenHash, tokenHash))
          );
      }
      return NextResponse.json({
        ok: true,
        message: "All other sessions have been signed out.",
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Action failed" }, { status: 500 });
  }
}
