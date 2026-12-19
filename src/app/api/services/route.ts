import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { db, services, serviceInquiries } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit, sanitizeText } from "@/lib/utils";
import { sendTransactionalEmail } from "@/lib/email";
import { createNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const rows = await db
    .select()
    .from(services)
    .where(eq(services.isPublished, true))
    .orderBy(asc(services.sortOrder), asc(services.createdAt));

  return NextResponse.json({ services: rows });
}

const inquirySchema = z.object({
  serviceId: z.string().uuid().optional().nullable(),
  customerName: z.string().min(2, "Please enter your name").max(120),
  email: z.string().email("Please enter a valid email address").max(160),
  phone: z.string().min(6, "Please enter a valid phone / WhatsApp number").max(30),
  requiredService: z.string().min(2, "Please select a service").max(120),
  projectBudget: z.string().min(2, "Please select a project budget").max(80),
  projectDescription: z
    .string()
    .min(15, "Please provide at least 15 characters describing your project")
    .max(3000),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`inquiry:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many submissions. Please wait a minute." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = inquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid inquiry form data" },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();
    const [created] = await db
      .insert(serviceInquiries)
      .values({
        serviceId: parsed.data.serviceId || null,
        userId: user?.id ?? null,
        customerName: sanitizeText(parsed.data.customerName, 120),
        email: parsed.data.email.trim().toLowerCase(),
        phone: sanitizeText(parsed.data.phone, 30),
        requiredService: sanitizeText(parsed.data.requiredService, 120),
        projectBudget: sanitizeText(parsed.data.projectBudget, 80),
        projectDescription: sanitizeText(parsed.data.projectDescription, 3000),
        status: "new",
      })
      .returning();

    await createNotification({
      type: "inquiry",
      title: "New service inquiry",
      message: `${created.customerName} requested ${created.requiredService} (${created.projectBudget}).`,
      link: "inquiries",
      metadata: { serviceInquiryId: created.id },
    });

    await sendTransactionalEmail({
      to: created.email,
      subject: `We received your Brixon7 service inquiry: ${created.requiredService}`,
      html: `<p>Hi ${created.customerName},</p><p>Thank you for reaching out about <strong>${created.requiredService}</strong>. We have logged your inquiry and will reply within 24 hours.</p>`,
    });

    return NextResponse.json(
      {
        inquiry: created,
        message: "Service inquiry submitted successfully! Our team will contact you shortly.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Service inquiry error:", err);
    return NextResponse.json(
      { error: "Failed to submit inquiry" },
      { status: 500 }
    );
  }
}
