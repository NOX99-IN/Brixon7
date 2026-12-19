import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import { and, eq } from "drizzle-orm";
import { db, orders, orderItems, productFiles, productDownloads } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import {
  resolvePrivateFilePath,
  verifySignedDownloadToken,
} from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const payload = verifySignedDownloadToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: "Download link has expired or is invalid. Please refresh your Download Library." },
        { status: 403 }
      );
    }

    const user = await getCurrentUser();
    if (!user || (user.id !== payload.userId && !user.isAdmin)) {
      return NextResponse.json(
        { error: "Unauthorized access to private digital download." },
        { status: 403 }
      );
    }

    // Re-verify order payment status directly in PostgreSQL
    const [order] = await db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.id, payload.orderId),
          eq(orders.userId, payload.userId),
          eq(orders.paymentStatus, "paid")
        )
      )
      .limit(1);

    if (!order) {
      return NextResponse.json(
        { error: "Verified payment required before downloading this product." },
        { status: 403 }
      );
    }

    const [file] = await db
      .select()
      .from(productFiles)
      .where(eq(productFiles.id, payload.fileId))
      .limit(1);

    if (!file) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    // Verify product actually belongs to that paid order
    const [itemMatch] = await db
      .select()
      .from(orderItems)
      .where(
        and(
          eq(orderItems.orderId, order.id),
          eq(orderItems.productId, file.productId)
        )
      )
      .limit(1);

    if (!itemMatch) {
      return NextResponse.json(
        { error: "This file is not linked to your purchased order." },
        { status: 403 }
      );
    }

    await db.insert(productDownloads).values({
      productId: file.productId,
      fileId: file.id,
      userId: user.id,
      orderId: order.id,
    });

    const diskPath = resolvePrivateFilePath(file.filePath);
    const data = await fs.readFile(diskPath);

    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": file.mimeType || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${file.fileName}"`,
        "Cache-Control": "private, no-store, max-age=0",
      },
    });
  } catch (err) {
    console.error("Download error:", err);
    return NextResponse.json(
      { error: "Unable to serve requested digital file." },
      { status: 404 }
    );
  }
}
