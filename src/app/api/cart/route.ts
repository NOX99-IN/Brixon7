import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db, carts, products } from "@/db";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ items: [], subtotalInr: 0, totalInr: 0, count: 0 });
  }

  const rows = await db
    .select({
      cart: carts,
      product: products,
    })
    .from(carts)
    .innerJoin(products, eq(carts.productId, products.id))
    .where(and(eq(carts.userId, user.id), eq(products.isPublished, true)));

  let subtotalInr = 0;
  let totalInr = 0;
  const items = rows.map(({ cart, product }) => {
    const effectivePrice =
      product.discountPriceInr !== null && product.discountPriceInr >= 0
        ? product.discountPriceInr
        : product.priceInr;
    subtotalInr += product.priceInr * cart.quantity;
    totalInr += effectivePrice * cart.quantity;
    return {
      id: cart.id,
      productId: product.id,
      quantity: cart.quantity,
      title: product.title,
      slug: product.slug,
      thumbnailUrl: product.thumbnailUrl,
      priceInr: product.priceInr,
      discountPriceInr: product.discountPriceInr,
      effectivePriceInr: effectivePrice,
    };
  });

  return NextResponse.json({
    items,
    subtotalInr,
    discountInr: Math.max(0, subtotalInr - totalInr),
    totalInr,
    count: items.reduce((acc, i) => acc + i.quantity, 0),
  });
}

const addCartSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(10).default(1),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to save items to your cart." },
      { status: 401 }
    );
  }

  const body = await req.json();
  const parsed = addCartSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid product" }, { status: 400 });
  }

  const [prod] = await db
    .select()
    .from(products)
    .where(and(eq(products.id, parsed.data.productId), eq(products.isPublished, true)))
    .limit(1);

  if (!prod) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const existing = await db
    .select()
    .from(carts)
    .where(and(eq(carts.userId, user.id), eq(carts.productId, prod.id)))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(carts)
      .set({
        quantity: Math.min(10, existing[0].quantity + parsed.data.quantity),
        updatedAt: new Date(),
      })
      .where(eq(carts.id, existing[0].id));
  } else {
    await db.insert(carts).values({
      userId: user.id,
      productId: prod.id,
      quantity: parsed.data.quantity,
    });
  }

  return NextResponse.json({ ok: true, message: "Added to cart" });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const productId = searchParams.get("productId");

  if (productId) {
    await db
      .delete(carts)
      .where(and(eq(carts.userId, user.id), eq(carts.productId, productId)));
  } else {
    await db.delete(carts).where(eq(carts.userId, user.id));
  }

  return NextResponse.json({ ok: true });
}
