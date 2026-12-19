import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, asc, eq, sql } from "drizzle-orm";
import { db, conversations, messages } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { sanitizeText } from "@/lib/utils";
import { createNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

async function authorizeConversation(
  conversationId: string,
  guestEmail?: string | null
) {
  const user = await getCurrentUser();
  const [conv] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, conversationId))
    .limit(1);

  if (!conv) return { allowed: false, status: 404 as const, conv: null, user };
  if (user?.isAdmin) return { allowed: true, status: 200 as const, conv, user };
  if (user && conv.userId === user.id) {
    return { allowed: true, status: 200 as const, conv, user };
  }
  if (!conv.userId && guestEmail && conv.guestEmail === guestEmail.toLowerCase()) {
    return { allowed: true, status: 200 as const, conv, user };
  }
  return { allowed: false, status: 403 as const, conv: null, user };
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { searchParams } = new URL(req.url);
  const guestEmail = searchParams.get("guestEmail");
  const asAdmin = searchParams.get("scope") === "admin";

  const auth = await authorizeConversation(id, guestEmail);
  if (!auth.allowed || !auth.conv) {
    return NextResponse.json({ error: "Unauthorized" }, { status: auth.status });
  }

  const thread = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.createdAt));

  // Clear unread counter for the reader
  if (asAdmin && auth.user?.isAdmin) {
    if (auth.conv.unreadByAdmin > 0) {
      await db
        .update(conversations)
        .set({ unreadByAdmin: 0 })
        .where(eq(conversations.id, id));
      await db
        .update(messages)
        .set({ isRead: true })
        .where(
          and(eq(messages.conversationId, id), eq(messages.senderRole, "customer"))
        );
    }
  } else if (auth.conv.unreadByCustomer > 0) {
    await db
      .update(conversations)
      .set({ unreadByCustomer: 0 })
      .where(eq(conversations.id, id));
    await db
      .update(messages)
      .set({ isRead: true })
      .where(
        and(eq(messages.conversationId, id), eq(messages.senderRole, "admin"))
      );
  }

  return NextResponse.json({ conversation: auth.conv, messages: thread });
}

const sendSchema = z.object({
  body: z.string().min(1, "Message cannot be empty").max(2500),
  guestEmail: z.string().email().optional(),
  asAdmin: z.boolean().optional(),
  attachmentUrl: z.string().max(500).optional().nullable(),
  attachmentName: z.string().max(200).optional().nullable(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const raw = await req.json();
    const parsed = sendSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid message" },
        { status: 400 }
      );
    }

    const auth = await authorizeConversation(id, parsed.data.guestEmail);
    if (!auth.allowed || !auth.conv) {
      return NextResponse.json({ error: "Unauthorized" }, { status: auth.status });
    }

    const isAdminSender = Boolean(parsed.data.asAdmin && auth.user?.isAdmin);
    const now = new Date();

    const [created] = await db
      .insert(messages)
      .values({
        conversationId: id,
        senderId: auth.user?.id ?? null,
        senderRole: isAdminSender ? "admin" : "customer",
        body: sanitizeText(parsed.data.body, 2500),
        attachmentUrl: parsed.data.attachmentUrl || null,
        attachmentName: parsed.data.attachmentName || null,
        isRead: false,
      })
      .returning();

    await db
      .update(conversations)
      .set({
        lastMessageAt: now,
        updatedAt: now,
        status: isAdminSender ? auth.conv.status : "open",
        unreadByAdmin: isAdminSender
          ? 0
          : sql`${conversations.unreadByAdmin} + 1`,
        unreadByCustomer: isAdminSender
          ? sql`${conversations.unreadByCustomer} + 1`
          : 0,
      })
      .where(eq(conversations.id, id));

    if (!isAdminSender) {
      await createNotification({
        type: "chat",
        title: "New support message",
        message: `${auth.conv.subject}: ${parsed.data.body.slice(0, 140)}`,
        link: "chat",
        metadata: { conversationId: id },
      });
    }

    return NextResponse.json({ message: created }, { status: 201 });
  } catch (err) {
    console.error("Send message error:", err);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}
