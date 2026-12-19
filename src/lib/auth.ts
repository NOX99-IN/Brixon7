import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db, profiles, adminUsers, authSessions, authTokens } from "@/db";
import {
  hasPermission,
  normalizeAdminRole,
  type AdminPermission,
} from "./rbac";

export const SESSION_COOKIE_NAME = "brixon7_session";
const SESSION_TTL_DAYS = 14;

export interface SafeUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  bio: string | null;
  company: string | null;
  website: string | null;
  role: string;
  isAdmin: boolean;
  adminRole: string | null;
  emailVerified: boolean;
  createdAt: Date;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function createSession(
  userId: string,
  userAgent?: string,
  ipAddress?: string
): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.insert(authSessions).values({
    userId,
    tokenHash,
    expiresAt,
    userAgent: userAgent?.slice(0, 250) ?? null,
    ipAddress: ipAddress?.slice(0, 100) ?? null,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return { rawToken, expiresAt };
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    await db.delete(authSessions).where(eq(authSessions.tokenHash, tokenHash));
  }
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const tokenHash = hashToken(rawToken);
    const now = new Date();

    const rows = await db
      .select({
        profile: profiles,
        admin: adminUsers,
      })
      .from(authSessions)
      .innerJoin(profiles, eq(authSessions.userId, profiles.id))
      .leftJoin(
        adminUsers,
        and(eq(adminUsers.userId, profiles.id), eq(adminUsers.isActive, true))
      )
      .where(and(eq(authSessions.tokenHash, tokenHash), gt(authSessions.expiresAt, now)))
      .limit(1);

    if (!rows.length) return null;

    const { profile, admin } = rows[0];
    const isAdmin = profile.role === "admin" && Boolean(admin?.isActive);

    return {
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
      createdAt: profile.createdAt,
    };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

/**
 * Server-side admin guard with optional role-based permission check.
 * Always verifies the active admin_users record via the database session.
 */
export async function requireAdmin(
  permission?: AdminPermission
): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    throw new Error("FORBIDDEN");
  }
  if (permission && !hasPermission(user.adminRole, permission)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}

export async function hasAnyAdmin(): Promise<boolean> {
  const existing = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(eq(adminUsers.isActive, true))
    .limit(1);
  return existing.length > 0;
}

export async function createAuthToken(
  userId: string,
  type: "email_verification" | "password_reset",
  ttlMinutes = 60
): Promise<string> {
  const rawToken = crypto.randomBytes(24).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

  await db.insert(authTokens).values({
    userId,
    tokenHash,
    type,
    expiresAt,
  });

  return rawToken;
}

export async function consumeAuthToken(
  rawToken: string,
  type: "email_verification" | "password_reset"
): Promise<{ userId: string } | null> {
  const tokenHash = hashToken(rawToken);
  const now = new Date();

  const rows = await db
    .select()
    .from(authTokens)
    .where(
      and(
        eq(authTokens.tokenHash, tokenHash),
        eq(authTokens.type, type),
        isNull(authTokens.usedAt),
        gt(authTokens.expiresAt, now)
      )
    )
    .limit(1);

  if (!rows.length) return null;

  await db
    .update(authTokens)
    .set({ usedAt: now })
    .where(eq(authTokens.id, rows[0].id));

  return { userId: rows[0].userId };
}
