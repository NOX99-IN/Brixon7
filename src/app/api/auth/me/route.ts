import { NextResponse } from "next/server";
import { getCurrentUser, hasAnyAdmin } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const [user, adminExists] = await Promise.all([getCurrentUser(), hasAnyAdmin()]);
  return NextResponse.json({
    user,
    hasAdmin: adminExists,
  });
}
