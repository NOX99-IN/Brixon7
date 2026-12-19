import { db, notifications } from "@/db";

export type NotificationType =
  | "order"
  | "payment_success"
  | "payment_failed"
  | "customer"
  | "inquiry"
  | "chat"
  | "product_purchase"
  | "system";

/**
 * Fire-and-forget admin notification writer. Never throws into business flows.
 */
export async function createNotification(input: {
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await db.insert(notifications).values({
      type: input.type,
      title: input.title.slice(0, 200),
      message: input.message.slice(0, 1000),
      link: input.link ?? null,
      metadata: input.metadata ?? null,
    });
  } catch (err) {
    console.error("Notification write failed:", err);
  }
}
