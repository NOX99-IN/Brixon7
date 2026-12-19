import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db, serviceInquiries, contactMessages } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { sanitizeText } from "@/lib/utils";

export const dynamic = "force-dynamic";

const INQUIRY_STATUSES = [
  "new",
  "contacted",
  "in_progress",
  "completed",
  "rejected",
] as const;

export async function GET() {
  try {
    await requireAdmin("inquiries");
    const [inquiries, contacts] = await Promise.all([
      db
        .select()
        .from(serviceInquiries)
        .orderBy(desc(serviceInquiries.createdAt)),
      db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)),
    ]);

    return NextResponse.json({
      serviceInquiries: inquiries,
      contactMessages: contacts,
      statuses: INQUIRY_STATUSES,
    });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin("inquiries");
    const body = await req.json();
    const { type, id, status, adminNotes } = body as {
      type: "service_inquiry" | "contact_message";
      id: string;
      status: string;
      adminNotes?: string;
    };

    if (!id || !status) {
      return NextResponse.json({ error: "Invalid update" }, { status: 400 });
    }
    if (!(INQUIRY_STATUSES as readonly string[]).includes(status)) {
      return NextResponse.json({ error: "Invalid inquiry status" }, { status: 400 });
    }

    if (type === "service_inquiry") {
      const [updated] = await db
        .update(serviceInquiries)
        .set({
          status,
          adminNotes:
            adminNotes !== undefined ? sanitizeText(adminNotes, 1500) : undefined,
          updatedAt: new Date(),
        })
        .where(eq(serviceInquiries.id, id))
        .returning();
      return NextResponse.json({ inquiry: updated });
    }

    const [updated] = await db
      .update(contactMessages)
      .set({
        status,
        adminNotes:
          adminNotes !== undefined ? sanitizeText(adminNotes, 1500) : undefined,
        updatedAt: new Date(),
      })
      .where(eq(contactMessages.id, id))
      .returning();
    return NextResponse.json({ contactMessage: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update inquiry" }, { status: 500 });
  }
}
