import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, adminUsers, profiles, loginLogs } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { ADMIN_ROLES, type AdminRole } from "@/lib/rbac";

export const dynamic = "force-dynamic";

async function activeSuperAdminCount(): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)` })
    .from(adminUsers)
    .where(
      and(eq(adminUsers.adminRole, "super_admin"), eq(adminUsers.isActive, true))
    );
  return Number(row?.count ?? 0);
}

export async function GET() {
  try {
    await requireAdmin("team");
    const [rows, logs] = await Promise.all([
      db
        .select({
          id: adminUsers.id,
          userId: adminUsers.userId,
          adminRole: adminUsers.adminRole,
          isActive: adminUsers.isActive,
          createdAt: adminUsers.createdAt,
          fullName: profiles.fullName,
          email: profiles.email,
          emailVerified: profiles.emailVerified,
        })
        .from(adminUsers)
        .innerJoin(profiles, eq(adminUsers.userId, profiles.id))
        .orderBy(desc(adminUsers.createdAt)),
      db.select().from(loginLogs).orderBy(desc(loginLogs.createdAt)).limit(60),
    ]);

    return NextResponse.json({ admins: rows, loginLogs: logs, roles: ADMIN_ROLES });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const actor = await requireAdmin("team");
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const adminRole = String(body?.adminRole || "manager") as AdminRole;

    if (!email || !ADMIN_ROLES.includes(adminRole)) {
      return NextResponse.json(
        { error: "Valid email and admin role are required." },
        { status: 400 }
      );
    }

    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.email, email))
      .limit(1);

    if (!profile) {
      return NextResponse.json(
        {
          error:
            "No registered account found with this email. The user must register first.",
        },
        { status: 404 }
      );
    }

    const existing = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.userId, profile.id))
      .limit(1);

    let admin;
    if (existing.length > 0) {
      [admin] = await db
        .update(adminUsers)
        .set({ adminRole, isActive: true, updatedAt: new Date() })
        .where(eq(adminUsers.id, existing[0].id))
        .returning();
    } else {
      [admin] = await db
        .insert(adminUsers)
        .values({ userId: profile.id, adminRole, isActive: true, permissions: [] })
        .returning();
    }

    await db
      .update(profiles)
      .set({ role: "admin", updatedAt: new Date() })
      .where(eq(profiles.id, profile.id));

    return NextResponse.json({
      admin: {
        ...admin,
        fullName: profile.fullName,
        email: profile.email,
      },
      message: `${profile.email} assigned the ${adminRole.replace("_", " ")} role by ${actor.email}.`,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("Assign role error:", err);
    return NextResponse.json({ error: "Failed to assign role" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin("team");
    const body = await req.json();
    const { id, adminRole, isActive } = body as {
      id?: string;
      adminRole?: AdminRole;
      isActive?: boolean;
    };
    if (!id) {
      return NextResponse.json({ error: "Admin id is required" }, { status: 400 });
    }

    const [target] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.id, id))
      .limit(1);
    if (!target) {
      return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    }

    const losingSuper =
      target.adminRole === "super_admin" &&
      target.isActive &&
      ((adminRole && adminRole !== "super_admin") || isActive === false);

    if (losingSuper && (await activeSuperAdminCount()) <= 1) {
      return NextResponse.json(
        { error: "At least one active Super Admin must remain." },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(adminUsers)
      .set({
        adminRole: adminRole && ADMIN_ROLES.includes(adminRole) ? adminRole : target.adminRole,
        isActive: isActive !== undefined ? Boolean(isActive) : target.isActive,
        updatedAt: new Date(),
      })
      .where(eq(adminUsers.id, id))
      .returning();

    return NextResponse.json({ admin: updated, message: "Administrator updated." });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update admin" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const actor = await requireAdmin("team");
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Admin id is required" }, { status: 400 });
    }

    const [target] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.id, id))
      .limit(1);
    if (!target) {
      return NextResponse.json({ error: "Admin not found" }, { status: 404 });
    }
    if (target.userId === actor.id) {
      return NextResponse.json(
        { error: "You cannot revoke your own administrator access." },
        { status: 400 }
      );
    }
    if (
      target.adminRole === "super_admin" &&
      target.isActive &&
      (await activeSuperAdminCount()) <= 1
    ) {
      return NextResponse.json(
        { error: "At least one active Super Admin must remain." },
        { status: 400 }
      );
    }

    await db
      .update(adminUsers)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(adminUsers.id, id));
    await db
      .update(profiles)
      .set({ role: "customer", updatedAt: new Date() })
      .where(eq(profiles.id, target.userId));

    return NextResponse.json({ ok: true, message: "Administrator access revoked." });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to revoke admin" }, { status: 500 });
  }
}
