import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, orders, payments } from "@/db";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";
import { createNotification } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature") || "";

    if (!process.env.RAZORPAY_WEBHOOK_SECRET) {
      return NextResponse.json(
        { error: "RAZORPAY_WEBHOOK_SECRET is not configured" },
        { status: 503 }
      );
    }

    const isValid = verifyRazorpayWebhookSignature(rawBody, signature);
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid Razorpay webhook signature" },
        { status: 400 }
      );
    }

    const event = JSON.parse(rawBody);
    const eventType = String(event?.event || "");
    const paymentEntity = event?.payload?.payment?.entity;
    const refundEntity = event?.payload?.refund?.entity;

    const rzpOrderId: string | undefined =
      paymentEntity?.order_id || event?.payload?.order?.entity?.id;
    const rzpPaymentId: string | undefined =
      paymentEntity?.id || refundEntity?.payment_id;

    if (!rzpOrderId && !rzpPaymentId) {
      return NextResponse.json({ received: true });
    }

    const now = new Date();

    if (eventType === "payment.captured" || eventType === "order.paid") {
      if (rzpOrderId) {
        const [order] = await db
          .select()
          .from(orders)
          .where(eq(orders.razorpayOrderId, rzpOrderId))
          .limit(1);

        if (order && order.paymentStatus !== "paid") {
          await db
            .update(orders)
            .set({
              status: "completed",
              paymentStatus: "paid",
              paidAt: now,
              updatedAt: now,
            })
            .where(eq(orders.id, order.id));

          await db
            .update(payments)
            .set({
              razorpayPaymentId: rzpPaymentId ?? undefined,
              method: paymentEntity?.method ?? undefined,
              status: "captured",
              rawPayload: event,
              verifiedAt: now,
              updatedAt: now,
            })
            .where(eq(payments.orderId, order.id));

          await createNotification({
            type: "payment_success",
            title: "Razorpay payment captured",
            message: `Payment ${rzpPaymentId ?? ""} captured via webhook for order ${order.orderNumber}.`,
            link: "orders",
          });
        }
      }
    } else if (eventType === "payment.failed") {
      if (rzpOrderId) {
        const [order] = await db
          .select()
          .from(orders)
          .where(eq(orders.razorpayOrderId, rzpOrderId))
          .limit(1);
        if (order && order.paymentStatus !== "paid") {
          await db
            .update(orders)
            .set({
              status: "failed",
              paymentStatus: "failed",
              updatedAt: now,
            })
            .where(eq(orders.id, order.id));

          await db
            .update(payments)
            .set({
              razorpayPaymentId: rzpPaymentId ?? undefined,
              status: "failed",
              failureReason:
                paymentEntity?.error_description || "Payment failed via webhook",
              rawPayload: event,
              updatedAt: now,
            })
            .where(eq(payments.orderId, order.id));

          await createNotification({
            type: "payment_failed",
            title: "Razorpay payment failed",
            message: `Payment failed via webhook for order ${order.orderNumber}.`,
            link: "orders",
          });
        }
      }
    } else if (eventType === "refund.processed" && rzpPaymentId) {
      const [pay] = await db
        .select()
        .from(payments)
        .where(eq(payments.razorpayPaymentId, rzpPaymentId))
        .limit(1);
      if (pay) {
        await db
          .update(payments)
          .set({
            status: "refunded",
            refundId: refundEntity?.id ?? pay.refundId,
            refundedAt: now,
            rawPayload: event,
            updatedAt: now,
          })
          .where(eq(payments.id, pay.id));

        await db
          .update(orders)
          .set({
            status: "refunded",
            paymentStatus: "refunded",
            updatedAt: now,
          })
          .where(eq(orders.id, pay.orderId));

        await createNotification({
          type: "payment_failed",
          title: "Refund processed",
          message: `Refund ${refundEntity?.id ?? ""} processed for order ${pay.orderId}.`,
          link: "orders",
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Razorpay webhook error:", err);
    return NextResponse.json(
      { error: "Webhook processing error" },
      { status: 500 }
    );
  }
}
