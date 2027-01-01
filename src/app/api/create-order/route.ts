import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import {
  createRazorpayOrderRecord,
  RazorpayServiceError,
} from "@/lib/razorpay";
import { resolveAuthoritativeCheckout } from "@/lib/server-pricing";

export async function POST(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      amount,
      currency = "INR",
      receipt,
      items,
      paymentMethod = "RAZORPAY",
      applyLoyaltyDiscount = false,
    } = body || {};

    let amountPaise = Number(amount);

    if (Array.isArray(items) && items.length > 0) {
      const rzpMethod = paymentMethod === "PARTIAL_COD" ? "PARTIAL_COD" : "RAZORPAY";
      const resolved = await resolveAuthoritativeCheckout({
        userId: session.user.id,
        items,
        paymentMethod: rzpMethod,
        applyLoyaltyDiscount: Boolean(applyLoyaltyDiscount),
      });
      const payable =
        rzpMethod === "PARTIAL_COD"
          ? resolved.pricing.payableNow
          : resolved.pricing.total;
      amountPaise = Math.round(payable * 100);
    }

    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      return NextResponse.json(
        { error: "Minimum order amount is 100 paise (₹1.00)." },
        { status: 400 }
      );
    }

    const created = await createRazorpayOrderRecord({
      amountPaise,
      currency,
      receipt,
    });

    return NextResponse.json({
      success: true,
      ...created,
    });
  } catch (error: any) {
    console.error("[CREATE_ORDER_ERROR]", error);
    const status = error instanceof RazorpayServiceError ? error.status : 500;
    return NextResponse.json(
      { error: error?.message || "Failed to create Razorpay order" },
      { status }
    );
  }
}
