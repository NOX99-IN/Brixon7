import { db, loginLogs } from "@/db";

/**
 * Records authentication activity for the admin security audit trail.
 * Never throws — security logging must never block login flows.
 */
export async function recordLoginEvent(params: {
  userId?: string | null;
  email: string;
  status: "success" | "failed" | "logout";
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<void> {
  try {
    await db.insert(loginLogs).values({
      userId: params.userId ?? null,
      email: params.email.trim().toLowerCase().slice(0, 160),
      status: params.status,
      ipAddress: params.ipAddress?.slice(0, 120) ?? null,
      userAgent: params.userAgent?.slice(0, 250) ?? null,
    });
  } catch (err) {
    console.error("Login activity log failed:", err);
  }
}
