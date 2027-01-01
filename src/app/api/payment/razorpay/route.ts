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
      items,
      applyLoyaltyDiscount = false,
      paymentMethod = "RAZORPAY",
      amount: fallbackAmount,
      currency = "INR",
      receipt,
    } = body;

    let finalAmountInr = 0;
    let pricing = null;

    const rzpMethod = paymentMethod === "PARTIAL_COD" ? "PARTIAL_COD" : "RAZORPAY";

    if (Array.isArray(items) && items.length > 0) {
      const resolved = await resolveAuthoritativeCheckout({
        userId: session.user.id,
        items,
        paymentMethod: rzpMethod,
        applyLoyaltyDiscount: Boolean(applyLoyaltyDiscount),
      });
      pricing = resolved.pricing;
      // For PARTIAL_COD, charge ONLY the advance (₹99) online via Razorpay
      finalAmountInr =
        rzpMethod === "PARTIAL_COD"
          ? resolved.pricing.payableNow
          : resolved.pricing.total;
    } else if (Number.isFinite(Number(fallbackAmount)) && Number(fallbackAmount) > 0) {
      finalAmountInr = Number(Number(fallbackAmount).toFixed(2));
    }

    const amountPaise = Math.round(finalAmountInr * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      return NextResponse.json(
        { error: "Minimum payable amount is ₹1.00 (100 paise)." },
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
      pricing,
    });
  } catch (error: any) {
    console.error("[RAZORPAY_CREATE_ORDER_ERROR]", error);
    const status = error instanceof RazorpayServiceError ? error.status : 500;
    return NextResponse.json(
      { error: error?.message || "Failed to initiate Razorpay order" },
      { status }
    );
  }
}
