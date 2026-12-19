import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const session = await getSessionOrJwt(req);

    if (!session || !session.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, isSandbox } = await req.json();

    if (isSandbox) {
      return NextResponse.json({ success: true, verified: true, isSandbox: true });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keySecret) {
      return new NextResponse("Razorpay secret key not configured", { status: 500 });
    }

    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(body.toString())
      .digest("hex");

    const isAuthentic = expectedSignature === razorpay_signature;

    if (isAuthentic) {
      return NextResponse.json({ success: true, verified: true });
    } else {
      return new NextResponse("Payment verification failed", { status: 400 });
    }
  } catch (error) {
    console.error("[RAZORPAY_VERIFY_ERROR]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
