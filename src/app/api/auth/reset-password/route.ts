import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, profiles, authSessions } from "@/db";
import { consumeAuthToken, hashPassword } from "@/lib/auth";

const schema = z.object({
  token: z.string().min(10, "Invalid reset token"),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request" },
        { status: 400 }
      );
    }

    const valid = await consumeAuthToken(parsed.data.token, "password_reset");
    if (!valid) {
      return NextResponse.json(
        { error: "This password reset link is invalid or has expired." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    await db
      .update(profiles)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(profiles.id, valid.userId));

    // Invalidate previous sessions on password reset
    await db.delete(authSessions).where(eq(authSessions.userId, valid.userId));

    return NextResponse.json({
      ok: true,
      message: "Password updated successfully. You can now sign in with your new password.",
    });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json(
      { error: "Failed to reset password" },
      { status: 500 }
    );
  }
}
