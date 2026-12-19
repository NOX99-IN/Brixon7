import { NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { db, orders, orderItems, payments, productFiles } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { createSignedDownloadToken } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Strictly scoped to user.id — customers can never view other customers' orders
  const userOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.createdAt));

  if (userOrders.length === 0) {
    return NextResponse.json({ orders: [], downloads: [] });
  }

  const orderIds = userOrders.map((o) => o.id);
  const [items, userPayments] = await Promise.all([
    db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds)),
    db.select().from(payments).where(inArray(payments.orderId, orderIds)),
  ]);

  const paidProductIds = new Set<string>();
  const paidOrderByProduct = new Map<string, string>();
  for (const ord of userOrders) {
    if (ord.paymentStatus === "paid") {
      for (const item of items) {
        if (item.orderId === ord.id && item.productId) {
          paidProductIds.add(item.productId);
          paidOrderByProduct.set(item.productId, ord.id);
        }
      }
    }
  }

  const files =
    paidProductIds.size > 0
      ? await db
          .select()
          .from(productFiles)
          .where(inArray(productFiles.productId, Array.from(paidProductIds)))
      : [];

  const itemsByOrder = new Map<string, typeof items>();
  for (const item of items) {
    const arr = itemsByOrder.get(item.orderId) ?? [];
    arr.push(item);
    itemsByOrder.set(item.orderId, arr);
  }

  const paymentsByOrder = new Map<string, (typeof userPayments)[0]>();
  for (const pay of userPayments) {
    paymentsByOrder.set(pay.orderId, pay);
  }

  // Build time-limited signed download links ONLY for verified paid products
  const downloads = files.map((file) => {
    const orderId = paidOrderByProduct.get(file.productId)!;
    const itemMeta = items.find(
      (i) => i.orderId === orderId && i.productId === file.productId
    );
    const token = createSignedDownloadToken(
      {
        userId: user.id,
        orderId,
        fileId: file.id,
      },
      900
    );
    return {
      fileId: file.id,
      productId: file.productId,
      productTitle: itemMeta?.productTitle || "Digital Download",
      productThumbnail: itemMeta?.productThumbnail || null,
      fileName: file.fileName,
      fileSizeBytes: file.fileSizeBytes,
      version: file.version,
      downloadUrl: `/api/downloads/${token}`,
      expiresInMinutes: 15,
    };
  });

  return NextResponse.json({
    orders: userOrders.map((ord) => ({
      ...ord,
      items: itemsByOrder.get(ord.id) ?? [],
      payment: paymentsByOrder.get(ord.id) ?? null,
    })),
    downloads,
  });
}
