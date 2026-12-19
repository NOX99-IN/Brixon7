import { NextRequest, NextResponse } from "next/server";
import { destroySession, getCurrentUser } from "@/lib/auth";
import { recordLoginEvent } from "@/lib/security";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  await destroySession();
  if (user) {
    await recordLoginEvent({
      userId: user.id,
      email: user.email,
      status: "logout",
      ipAddress: req.headers.get("x-forwarded-for") || "local",
      userAgent: req.headers.get("user-agent") || null,
    });
  }
  return NextResponse.json({ ok: true });
}
