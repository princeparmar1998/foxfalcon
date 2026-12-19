import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import Razorpay from "razorpay";

export async function POST(req: Request) {
  try {
    const session = await getSessionOrJwt(req);

    if (!session || !session.user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { amount, currency = "INR" } = await req.json();

    if (!amount || amount <= 0) {
      return new NextResponse("Invalid amount", { status: 400 });
    }

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    // If Razorpay Keys are configured, use official Razorpay SDK
    if (keyId && keySecret && keyId !== "your_razorpay_key_id") {
      const instance = new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
      });

      const options = {
        amount: Math.round(amount * 100), // Amount in paise
        currency,
        receipt: `receipt_${Date.now()}`,
      };

      const order = await instance.orders.create(options);

      return NextResponse.json({
        success: true,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId,
        isSandbox: false
      });
    }

    // Demo/Sandbox fallback order for instant testing without locking checkout
    const mockOrderId = `order_mock_${Date.now()}`;
    return NextResponse.json({
      success: true,
      orderId: mockOrderId,
      amount: Math.round(amount * 100),
      currency,
      keyId: keyId || "rzp_test_knightos",
      isSandbox: true
    });
  } catch (error) {
    console.error("[RAZORPAY_CREATE_ORDER_ERROR]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
