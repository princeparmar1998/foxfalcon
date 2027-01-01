import crypto from "crypto";
import fs from "fs";
import path from "path";
import Razorpay from "razorpay";

const SETTINGS_FILE = path.join(process.cwd(), ".payment-settings.json");

export interface StoredPaymentSettings {
  keyId?: string;
  keySecret?: string;
  webhookSecret?: string;
  upiId?: string;
  updatedAt?: string;
}

export function readStoredPaymentSettings(): StoredPaymentSettings {
  try {
    if (!fs.existsSync(SETTINGS_FILE)) return {};
    const raw = fs.readFileSync(SETTINGS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch {
    return {};
  }
}

export function writeStoredPaymentSettings(next: StoredPaymentSettings): void {
  fs.writeFileSync(
    SETTINGS_FILE,
    JSON.stringify({ ...next, updatedAt: new Date().toISOString() }, null, 2),
    "utf8"
  );
}

export function getRazorpayCredentials(): { keyId: string; keySecret: string } | null {
  const stored = readStoredPaymentSettings();
  const keyId =
    stored.keyId?.trim() ||
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ||
    process.env.RAZORPAY_KEY_ID?.trim() ||
    "";
  const keySecret = stored.keySecret?.trim() || process.env.RAZORPAY_KEY_SECRET?.trim() || "";

  if (!keyId || !keySecret || keyId === "your_razorpay_key_id") {
    return null;
  }
  return { keyId, keySecret };
}

export function getRazorpayWebhookSecret(): string {
  const stored = readStoredPaymentSettings();
  return stored.webhookSecret?.trim() || process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || "";
}

export function getBusinessUpiId(): string {
  const stored = readStoredPaymentSettings();
  return stored.upiId?.trim() || process.env.NEXT_PUBLIC_UPI_ID?.trim() || "7554908899@upi";
}

export function getRazorpayMode(): "live" | "test" | "sandbox" {
  const creds = getRazorpayCredentials();
  if (!creds) return "sandbox";
  return creds.keyId.startsWith("rzp_live_") ? "live" : "test";
}

export function isRazorpayLiveConfigured(): boolean {
  return Boolean(getRazorpayCredentials());
}

export class RazorpayServiceError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

/**
 * Creates a Razorpay Standard Checkout order in paise (minimum 100 paise = ₹1).
 */
export async function createRazorpayOrderRecord({
  amountPaise,
  currency = "INR",
  receipt,
}: {
  amountPaise: number;
  currency?: string;
  receipt?: string;
}): Promise<{
  order_id: string;
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  isSandbox: boolean;
}> {
  const normalizedPaise = Math.round(Number(amountPaise));
  if (!Number.isFinite(normalizedPaise) || normalizedPaise < 100) {
    throw new RazorpayServiceError("Minimum order amount is 100 paise (₹1.00).", 400);
  }

  const creds = getRazorpayCredentials();
  if (!creds) {
    return {
      order_id: `order_mock_${Date.now()}`,
      orderId: `order_mock_${Date.now()}`,
      amount: normalizedPaise,
      currency,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_knightos",
      isSandbox: true,
    };
  }

  try {
    const instance = new Razorpay({
      key_id: creds.keyId,
      key_secret: creds.keySecret,
    });

    const order = await instance.orders.create({
      amount: normalizedPaise,
      currency,
      receipt: receipt || `rcpt_${Date.now()}`,
    });

    return {
      order_id: order.id,
      orderId: order.id,
      amount: Number(order.amount),
      currency: order.currency,
      keyId: creds.keyId,
      isSandbox: false,
    };
  } catch (err: any) {
    const statusCode = Number(err?.statusCode || 500);
    const desc =
      err?.error?.description ||
      err?.message ||
      "Failed to create Razorpay order";
    if (statusCode === 401) {
      throw new RazorpayServiceError(`Razorpay authentication failed: ${desc}`, 401);
    }
    if (statusCode === 400) {
      throw new RazorpayServiceError(desc, 400);
    }
    throw new RazorpayServiceError(desc, 500);
  }
}

/**
 * Verifies Razorpay Checkout payment signature using HMAC-SHA256.
 */
export function verifyRazorpaySignature({
  orderId,
  paymentId,
  signature,
  keySecret,
}: {
  orderId: string;
  paymentId: string;
  signature: string;
  keySecret: string;
}): boolean {
  if (!orderId || !paymentId || !signature || !keySecret) return false;
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Verifies Razorpay Webhook X-Razorpay-Signature against raw JSON payload.
 */
export function verifyRazorpayWebhookSignature({
  rawBody,
  signature,
  webhookSecret,
}: {
  rawBody: string;
  signature: string;
  webhookSecret: string;
}): boolean {
  if (!rawBody || !signature || !webhookSecret) return false;
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
