import { NextRequest } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db, conversations, messages } from "@/db";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  const { searchParams } = new URL(req.url);
  const conversationId = searchParams.get("conversationId");
  const scope = searchParams.get("scope");

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let active = true;
      let lastHash = "";

      req.signal.addEventListener("abort", () => {
        active = false;
        try {
          controller.close();
        } catch {
          // ignore
        }
      });

      const sendEvent = (event: string, data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          active = false;
        }
      };

      sendEvent("connected", { ok: true, timestamp: Date.now() });

      // Stream lightweight DB change notifications for 25 seconds before client auto-reconnects
      const maxTicks = 12;
      for (let tick = 0; tick < maxTicks && active; tick++) {
        try {
          if (conversationId) {
            const [latest] = await db
              .select({ id: messages.id, createdAt: messages.createdAt })
              .from(messages)
              .where(eq(messages.conversationId, conversationId))
              .orderBy(desc(messages.createdAt))
              .limit(1);
            const h = latest ? `${latest.id}:${latest.createdAt.getTime()}` : "empty";
            if (h !== lastHash) {
              lastHash = h;
              sendEvent("update", { conversationId, latestId: latest?.id ?? null });
            }
          } else if (scope === "admin" && user?.isAdmin) {
            const [latestConv] = await db
              .select({
                id: conversations.id,
                lastMessageAt: conversations.lastMessageAt,
                unreadByAdmin: conversations.unreadByAdmin,
              })
              .from(conversations)
              .orderBy(desc(conversations.lastMessageAt))
              .limit(1);
            const h = latestConv
              ? `${latestConv.id}:${latestConv.lastMessageAt.getTime()}:${latestConv.unreadByAdmin}`
              : "empty";
            if (h !== lastHash) {
              lastHash = h;
              sendEvent("inbox_update", { latestConvId: latestConv?.id ?? null });
            }
          }
        } catch {
          // Ignore transient query errors
        }
        await new Promise((r) => setTimeout(r, 2000));
      }

      if (active) {
        try {
          controller.close();
        } catch {
          // ignore
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
