import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db, contactMessages } from "@/db";
import { checkRateLimit, sanitizeText } from "@/lib/utils";
import { createNotification } from "@/lib/notifications";

const contactSchema = z.object({
  name: z.string().min(2, "Please enter your name").max(120),
  email: z.string().email("Please enter a valid email address").max(160),
  phone: z.string().max(30).optional().or(z.literal("")),
  inquiryType: z
    .enum(["general", "business", "partnership", "support"])
    .default("general"),
  subject: z.string().min(3, "Subject must be at least 3 characters").max(200),
  message: z
    .string()
    .min(10, "Message must be at least 10 characters")
    .max(4000),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`contact:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many messages sent. Please wait a minute." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid contact form data" },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(contactMessages)
      .values({
        name: sanitizeText(parsed.data.name, 120),
        email: parsed.data.email.trim().toLowerCase(),
        phone: parsed.data.phone ? sanitizeText(parsed.data.phone, 30) : null,
        inquiryType: parsed.data.inquiryType,
        subject: sanitizeText(parsed.data.subject, 200),
        message: sanitizeText(parsed.data.message, 4000),
        status: "new",
      })
      .returning();

    await createNotification({
      type: "inquiry",
      title: "New contact message",
      message: `${created.name} (${created.email}) — ${created.subject}`,
      link: "inquiries",
      metadata: { contactMessageId: created.id },
    });

    return NextResponse.json(
      {
        id: created.id,
        message: "Thank you! Your message has been saved and routed to the Brixon7 inbox.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Contact form error:", err);
    return NextResponse.json(
      { error: "Failed to save contact message" },
      { status: 500 }
    );
  }
}
