import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import Razorpay from "razorpay";
import {
  getBusinessUpiId,
  getRazorpayCredentials,
  getRazorpayMode,
  getRazorpayWebhookSecret,
  readStoredPaymentSettings,
  writeStoredPaymentSettings,
} from "@/lib/razorpay";

function maskSecret(val: string): string {
  if (!val) return "";
  if (val.length <= 6) return "••••••";
  return `${"•".repeat(Math.min(14, val.length - 4))}${val.slice(-4)}`;
}

export async function GET(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const creds = getRazorpayCredentials();
    const webhookSecret = getRazorpayWebhookSecret();

    return NextResponse.json({
      configured: Boolean(creds),
      mode: getRazorpayMode(),
      keyId: creds?.keyId || "",
      hasSecret: Boolean(creds?.keySecret),
      keySecretMasked: creds?.keySecret ? maskSecret(creds.keySecret) : "",
      hasWebhookSecret: Boolean(webhookSecret),
      webhookSecretMasked: webhookSecret ? maskSecret(webhookSecret) : "",
      upiId: getBusinessUpiId(),
    });
  } catch (error) {
    console.error("[ADMIN_PAYMENT_SETTINGS_GET]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const existing = readStoredPaymentSettings();
    const envCreds = getRazorpayCredentials();

    const keyId = typeof body.keyId === "string" ? body.keyId.trim() : existing.keyId || "";
    const incomingSecret = typeof body.keySecret === "string" ? body.keySecret.trim() : "";
    const keySecret = incomingSecret || existing.keySecret || envCreds?.keySecret || "";
    const incomingWebhook = typeof body.webhookSecret === "string" ? body.webhookSecret.trim() : "";
    const webhookSecret = incomingWebhook || existing.webhookSecret || "";
    const upiId =
      typeof body.upiId === "string" && body.upiId.trim()
        ? body.upiId.trim()
        : existing.upiId || getBusinessUpiId();

    if (keyId && !keyId.startsWith("rzp_test_") && !keyId.startsWith("rzp_live_")) {
      return NextResponse.json(
        { error: "Razorpay Key ID must start with rzp_test_ or rzp_live_" },
        { status: 400 }
      );
    }

    if (keyId && !keySecret) {
      return NextResponse.json(
        { error: "Please provide your Razorpay Key Secret." },
        { status: 400 }
      );
    }

    // Validate live/test Razorpay credentials directly against Razorpay API
    if (keyId && keySecret) {
      try {
        const instance = new Razorpay({ key_id: keyId, key_secret: keySecret });
        await instance.orders.all({ count: 1 });
      } catch (rzpErr: any) {
        const desc = rzpErr?.error?.description || rzpErr?.message || "Invalid Razorpay keys";
        return NextResponse.json(
          { error: `Razorpay verification failed: ${desc}` },
          { status: 400 }
        );
      }
    }

    writeStoredPaymentSettings({
      keyId,
      keySecret,
      webhookSecret,
      upiId,
    });

    const creds = getRazorpayCredentials();
    return NextResponse.json({
      success: true,
      configured: Boolean(creds),
      mode: getRazorpayMode(),
      keyId: creds?.keyId || "",
      hasSecret: Boolean(creds?.keySecret),
      keySecretMasked: creds?.keySecret ? maskSecret(creds.keySecret) : "",
      hasWebhookSecret: Boolean(webhookSecret),
      webhookSecretMasked: webhookSecret ? maskSecret(webhookSecret) : "",
      upiId: getBusinessUpiId(),
    });
  } catch (error) {
    console.error("[ADMIN_PAYMENT_SETTINGS_POST]", error);
    return NextResponse.json({ error: "Failed to save payment settings" }, { status: 500 });
  }
}
