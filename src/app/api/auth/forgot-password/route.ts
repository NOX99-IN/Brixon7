import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, profiles } from "@/db";
import { createAuthToken } from "@/lib/auth";
import { getEmailConfigStatus, sendTransactionalEmail } from "@/lib/email";
import { checkRateLimit } from "@/lib/utils";

const schema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`forgot:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a minute." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const existing = await db
      .select()
      .from(profiles)
      .where(eq(profiles.email, email))
      .limit(1);

    const emailStatus = getEmailConfigStatus();

    if (!existing.length) {
      return NextResponse.json({
        ok: true,
        message: "If an account exists with that email, a password reset link has been generated.",
      });
    }

    const token = await createAuthToken(existing[0].id, "password_reset", 30);
    const resetUrl = `${req.nextUrl.origin}/auth/reset-password?token=${token}`;

    const sent = await sendTransactionalEmail({
      to: email,
      subject: "Reset your Brixon7 password",
      html: `<p>Click the link below to reset your password (expires in 30 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
    });

    return NextResponse.json({
      ok: true,
      emailSent: sent.sent,
      resetLinkPreview: !emailStatus.isConfigured ? resetUrl : undefined,
      message: sent.sent
        ? "Password reset link sent to your email."
        : "Reset token generated. Configure RESEND_API_KEY for live email delivery, or use the direct reset link below.",
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json(
      { error: "Failed to process password reset request" },
      { status: 500 }
    );
  }
}
