import { NextResponse } from "next/server";
import { getBusinessUpiId, getRazorpayMode, isRazorpayLiveConfigured } from "@/lib/razorpay";

export async function GET() {
  return NextResponse.json({
    razorpayConfigured: isRazorpayLiveConfigured(),
    mode: getRazorpayMode(),
    upiId: getBusinessUpiId(),
  });
}
