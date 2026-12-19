import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { db, conversations, messages, profiles } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { sanitizeText } from "@/lib/utils";
import { createNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope");
  const guestEmail = searchParams.get("guestEmail")?.trim().toLowerCase();

  if (scope === "admin") {
    if (!user?.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const rows = await db
      .select({
        conversation: conversations,
        profile: {
          id: profiles.id,
          fullName: profiles.fullName,
          email: profiles.email,
          avatarUrl: profiles.avatarUrl,
        },
      })
      .from(conversations)
      .leftJoin(profiles, eq(conversations.userId, profiles.id))
      .orderBy(desc(conversations.lastMessageAt));

    return NextResponse.json({
      conversations: rows.map((r) => ({
        ...r.conversation,
        customerName: r.profile?.fullName || r.conversation.guestName || "Guest",
        customerEmail: r.profile?.email || r.conversation.guestEmail || "",
      })),
    });
  }

  if (!user && !guestEmail) {
    return NextResponse.json({ conversations: [] });
  }

  const rows = user
    ? await db
        .select()
        .from(conversations)
        .where(eq(conversations.userId, user.id))
        .orderBy(desc(conversations.lastMessageAt))
    : await db
        .select()
        .from(conversations)
        .where(eq(conversations.guestEmail, guestEmail!))
        .orderBy(desc(conversations.lastMessageAt));

  return NextResponse.json({ conversations: rows });
}

const createConvSchema = z.object({
  subject: z.string().min(2).max(160).default("Support Inquiry"),
  message: z.string().min(1, "Please enter a message").max(2500),
  guestName: z.string().min(2).max(100).optional(),
  guestEmail: z.string().email().max(160).optional(),
  attachmentUrl: z.string().max(500).optional().nullable(),
  attachmentName: z.string().max(200).optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const parsed = createConvSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid message" },
        { status: 400 }
      );
    }

    if (!user && (!parsed.data.guestName || !parsed.data.guestEmail)) {
      return NextResponse.json(
        { error: "Please provide your name and email or sign in to start a support chat." },
        { status: 400 }
      );
    }

    const now = new Date();
    const [conv] = await db
      .insert(conversations)
      .values({
        userId: user?.id ?? null,
        guestName: user ? null : sanitizeText(parsed.data.guestName, 100),
        guestEmail: user ? null : parsed.data.guestEmail!.trim().toLowerCase(),
        subject: sanitizeText(parsed.data.subject, 160),
        status: "open",
        unreadByAdmin: 1,
        unreadByCustomer: 0,
        lastMessageAt: now,
      })
      .returning();

    const [msg] = await db
      .insert(messages)
      .values({
        conversationId: conv.id,
        senderId: user?.id ?? null,
        senderRole: "customer",
        body: sanitizeText(parsed.data.message, 2500),
        attachmentUrl: parsed.data.attachmentUrl || null,
        attachmentName: parsed.data.attachmentName || null,
        isRead: false,
      })
      .returning();

    await createNotification({
      type: "chat",
      title: "New support conversation",
      message: `${conv.subject}: ${parsed.data.message.slice(0, 140)}`,
      link: "chat",
      metadata: { conversationId: conv.id },
    });

    return NextResponse.json({ conversation: conv, message: msg }, { status: 201 });
  } catch (err) {
    console.error("Create conversation error:", err);
    return NextResponse.json(
      { error: "Failed to start conversation" },
      { status: 500 }
    );
  }
}
