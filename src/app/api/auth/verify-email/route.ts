import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, profiles } from "@/db";
import { consumeAuthToken } from "@/lib/auth";

const schema = z.object({
  token: z.string().min(10, "Invalid verification token"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid token" }, { status: 400 });
    }

    const valid = await consumeAuthToken(parsed.data.token, "email_verification");
    if (!valid) {
      return NextResponse.json(
        { error: "Verification link is invalid or has already been used." },
        { status: 400 }
      );
    }

    await db
      .update(profiles)
      .set({ emailVerified: true, updatedAt: new Date() })
      .where(eq(profiles.id, valid.userId));

    return NextResponse.json({
      ok: true,
      message: "Email verified successfully!",
    });
  } catch (err) {
    console.error("Verify email error:", err);
    return NextResponse.json(
      { error: "Failed to verify email" },
      { status: 500 }
    );
  }
}
