import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, profiles } from "@/db";
import { createAuthToken, createSession, hashPassword } from "@/lib/auth";
import { sendTransactionalEmail, getEmailConfigStatus } from "@/lib/email";
import { checkRateLimit, sanitizeText } from "@/lib/utils";
import { createNotification } from "@/lib/notifications";
import { recordLoginEvent } from "@/lib/security";

const registerSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().email("Please enter a valid email address").max(160),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100),
  phone: z.string().max(30).optional().or(z.literal("")),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`register:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again in a minute." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const fullName = sanitizeText(parsed.data.fullName, 100);
    const phone = parsed.data.phone ? sanitizeText(parsed.data.phone, 30) : null;

    const existing = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.email, email))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const [created] = await db
      .insert(profiles)
      .values({
        email,
        passwordHash,
        fullName,
        phone,
        role: "customer",
        emailVerified: false,
      })
      .returning();

    await createSession(created.id, req.headers.get("user-agent") ?? undefined, ip);
    await recordLoginEvent({
      userId: created.id,
      email,
      status: "success",
      ipAddress: ip,
      userAgent: req.headers.get("user-agent") || null,
    });
    await createNotification({
      type: "customer",
      title: "New customer registered",
      message: `${fullName} (${email}) just created a customer account.`,
      link: "customers",
      metadata: { userId: created.id },
    });
    const verifyToken = await createAuthToken(created.id, "email_verification", 60 * 24);
    const origin = req.nextUrl.origin;
    const verifyUrl = `${origin}/auth/verify-email?token=${verifyToken}`;

    const emailStatus = getEmailConfigStatus();
    const emailResult = await sendTransactionalEmail({
      to: email,
      subject: "Verify your Brixon7 account",
      html: `<p>Welcome to Brixon7, ${fullName}!</p><p>Verify your email by clicking: <a href="${verifyUrl}">${verifyUrl}</a></p>`,
    });

    return NextResponse.json(
      {
        user: {
          id: created.id,
          email: created.email,
          fullName: created.fullName,
          phone: created.phone,
          role: created.role,
          isAdmin: false,
          emailVerified: created.emailVerified,
        },
        emailSent: emailResult.sent,
        verificationLinkPreview: !emailStatus.isConfigured ? verifyUrl : undefined,
        message: emailResult.sent
          ? "Account created! Check your email to verify your address."
          : "Account created! Configure RESEND_API_KEY for automated emails, or use the direct verification link.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Failed to create account" },
      { status: 500 }
    );
  }
}
