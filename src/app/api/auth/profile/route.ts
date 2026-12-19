import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, profiles } from "@/db";
import { getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { sanitizeText } from "@/lib/utils";

const profileSchema = z.object({
  fullName: z.string().min(2).max(100),
  phone: z.string().max(30).optional().nullable(),
  bio: z.string().max(500).optional().nullable(),
  company: z.string().max(120).optional().nullable(),
  website: z.string().max(250).optional().nullable(),
  avatarUrl: z.string().max(500).optional().nullable(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(100).optional().or(z.literal("")),
});

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile data" },
        { status: 400 }
      );
    }

    const updateData: Record<string, unknown> = {
      fullName: sanitizeText(parsed.data.fullName, 100),
      phone: parsed.data.phone ? sanitizeText(parsed.data.phone, 30) : null,
      bio: parsed.data.bio ? sanitizeText(parsed.data.bio, 500) : null,
      company: parsed.data.company ? sanitizeText(parsed.data.company, 120) : null,
      website: parsed.data.website ? sanitizeText(parsed.data.website, 250) : null,
      avatarUrl: parsed.data.avatarUrl ? parsed.data.avatarUrl.trim().slice(0, 500) : null,
      updatedAt: new Date(),
    };

    if (parsed.data.newPassword && parsed.data.newPassword.length >= 8) {
      if (!parsed.data.currentPassword) {
        return NextResponse.json(
          { error: "Current password is required to set a new password." },
          { status: 400 }
        );
      }
      const [dbProfile] = await db
        .select()
        .from(profiles)
        .where(eq(profiles.id, user.id))
        .limit(1);

      const matches = await verifyPassword(
        parsed.data.currentPassword,
        dbProfile.passwordHash
      );
      if (!matches) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 400 }
        );
      }
      updateData.passwordHash = await hashPassword(parsed.data.newPassword);
    }

    const [updated] = await db
      .update(profiles)
      .set(updateData)
      .where(eq(profiles.id, user.id))
      .returning();

    return NextResponse.json({
      user: {
        id: updated.id,
        email: updated.email,
        fullName: updated.fullName,
        phone: updated.phone,
        avatarUrl: updated.avatarUrl,
        bio: updated.bio,
        company: updated.company,
        website: updated.website,
        role: updated.role,
        isAdmin: user.isAdmin,
        emailVerified: updated.emailVerified,
      },
      message: "Profile updated successfully.",
    });
  } catch (err) {
    console.error("Profile update error:", err);
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
