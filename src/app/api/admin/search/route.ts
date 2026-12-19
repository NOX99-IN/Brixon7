import { NextRequest, NextResponse } from "next/server";
import { desc, eq, ilike, or } from "drizzle-orm";
import {
  db,
  orders,
  profiles,
  products,
  projects,
  services,
  contactMessages,
  serviceInquiries,
  coupons,
} from "@/db";
import { requireAdmin } from "@/lib/auth";
import { hasPermission, type AdminPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

interface SearchResult {
  type: string;
  title: string;
  subtitle: string;
  module: string;
}

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const q = req.nextUrl.searchParams.get("q")?.trim() || "";
    if (q.length < 2) {
      return NextResponse.json({ results: [] });
    }
    const term = `%${q}%`;
    const can = (p: AdminPermission) => hasPermission(admin.adminRole, p);
    const results: SearchResult[] = [];

    if (can("orders")) {
      const rows = await db
        .select()
        .from(orders)
        .where(
          or(
            ilike(orders.orderNumber, term),
            ilike(orders.customerName, term),
            ilike(orders.customerEmail, term),
            ilike(orders.razorpayOrderId, term),
            ilike(orders.couponCode, term)
          )
        )
        .orderBy(desc(orders.createdAt))
        .limit(4);
      for (const r of rows) {
        results.push({
          type: "Order",
          title: `${r.orderNumber} · ₹${r.totalInr.toLocaleString("en-IN")}`,
          subtitle: `${r.customerName} · ${r.paymentStatus}`,
          module: "orders",
        });
      }
    }

    if (can("customers")) {
      const rows = await db
        .select({
          id: profiles.id,
          fullName: profiles.fullName,
          email: profiles.email,
        })
        .from(profiles)
        .where(or(ilike(profiles.fullName, term), ilike(profiles.email, term)))
        .orderBy(desc(profiles.createdAt))
        .limit(4);
      for (const r of rows) {
        results.push({
          type: "Customer",
          title: r.fullName,
          subtitle: r.email,
          module: "customers",
        });
      }
    }

    if (can("products")) {
      const rows = await db
        .select({ title: products.title, slug: products.slug })
        .from(products)
        .where(or(ilike(products.title, term), ilike(products.slug, term)))
        .limit(4);
      for (const r of rows) {
        results.push({ type: "Product", title: r.title, subtitle: r.slug, module: "products" });
      }
    }

    if (can("projects")) {
      const rows = await db
        .select({ title: projects.title, slug: projects.slug })
        .from(projects)
        .where(or(ilike(projects.title, term), ilike(projects.slug, term)))
        .limit(4);
      for (const r of rows) {
        results.push({
          type: "Application",
          title: r.title,
          subtitle: r.slug,
          module: "projects",
        });
      }
    }

    if (can("services")) {
      const rows = await db
        .select({ title: services.title })
        .from(services)
        .where(ilike(services.title, term))
        .limit(3);
      for (const r of rows) {
        results.push({ type: "Service", title: r.title, subtitle: "Service offering", module: "services" });
      }
    }

    if (can("inquiries")) {
      const [inq, msgs] = await Promise.all([
        db
          .select()
          .from(serviceInquiries)
          .where(
            or(
              ilike(serviceInquiries.customerName, term),
              ilike(serviceInquiries.email, term),
              ilike(serviceInquiries.requiredService, term)
            )
          )
          .limit(3),
        db
          .select()
          .from(contactMessages)
          .where(
            or(
              ilike(contactMessages.name, term),
              ilike(contactMessages.email, term),
              ilike(contactMessages.subject, term)
            )
          )
          .limit(3),
      ]);
      for (const r of inq) {
        results.push({
          type: "Service Inquiry",
          title: `${r.customerName} · ${r.requiredService}`,
          subtitle: r.status,
          module: "inquiries",
        });
      }
      for (const r of msgs) {
        results.push({
          type: "Contact Message",
          title: r.subject,
          subtitle: `${r.name} · ${r.status}`,
          module: "inquiries",
        });
      }
    }

    if (can("coupons")) {
      const rows = await db
        .select()
        .from(coupons)
        .where(eq(coupons.code, q.toUpperCase()))
        .limit(2);
      for (const r of rows) {
        results.push({
          type: "Coupon",
          title: r.code,
          subtitle: r.isActive ? "Active" : "Inactive",
          module: "coupons",
        });
      }
    }

    return NextResponse.json({ results: results.slice(0, 14) });
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
}
