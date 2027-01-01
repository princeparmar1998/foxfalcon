import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { getRazorpayCredentials, verifyRazorpaySignature } from "@/lib/razorpay";

export async function POST(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      isSandbox,
    } = body || {};

    const creds = getRazorpayCredentials();

    if (isSandbox && !creds) {
      return NextResponse.json({ success: true, verified: true, isSandbox: true });
    }

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json(
        { error: "Missing required fields: razorpay_order_id, razorpay_payment_id, razorpay_signature" },
        { status: 400 }
      );
    }

    if (!creds) {
      return NextResponse.json(
        { error: "Razorpay secret key not configured" },
        { status: 500 }
      );
    }

    const isAuthentic = verifyRazorpaySignature({
      orderId: String(razorpay_order_id),
      paymentId: String(razorpay_payment_id),
      signature: String(razorpay_signature),
      keySecret: creds.keySecret,
    });

    if (isAuthentic) {
      return NextResponse.json({ success: true, verified: true });
    }

    return NextResponse.json(
      { success: false, verified: false, error: "Payment signature mismatch" },
      { status: 400 }
    );
  } catch (error) {
    console.error("[RAZORPAY_VERIFY_ERROR]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
