import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getRazorpayWebhookSecret, verifyRazorpayWebhookSignature } from "@/lib/razorpay";

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature") || "";
    const webhookSecret = getRazorpayWebhookSecret();

    if (!webhookSecret) {
      return NextResponse.json(
        { error: "Razorpay webhook secret not configured" },
        { status: 500 }
      );
    }

    const valid = verifyRazorpayWebhookSignature({
      rawBody,
      signature,
      webhookSecret,
    });

    if (!valid) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const eventType = event?.event as string | undefined;
    const paymentEntity = event?.payload?.payment?.entity;
    const paymentId = paymentEntity?.id as string | undefined;

    if (paymentId) {
      const paymentRef = `rzp:${paymentId}`;
      if (eventType === "payment.captured") {
        await db.order.updateMany({
          where: { stripeSessionId: paymentRef, status: "PENDING" },
          data: { status: "PROCESSING" },
        });
      } else if (eventType === "payment.failed") {
        await db.order.updateMany({
          where: { stripeSessionId: paymentRef },
          data: { status: "REJECTED" },
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[RAZORPAY_WEBHOOK_ERROR]", error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
