import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import {
  checkDelhiveryServiceability,
  getDelhiveryConfig,
  readStoredShippingSettings,
  writeStoredShippingSettings,
  type DelhiveryEnv,
} from "@/lib/delhivery";

function maskToken(val: string): string {
  if (!val) return "";
  if (val.length <= 6) return "••••••";
  return `${"•".repeat(Math.min(16, val.length - 4))}${val.slice(-4)}`;
}

export async function GET(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const cfg = getDelhiveryConfig();
    return NextResponse.json({
      configured: cfg.configured,
      env: cfg.env,
      pickupLocation: cfg.pickupLocation,
      defaultPhone: cfg.defaultPhone,
      hasToken: Boolean(cfg.apiToken),
      tokenMasked: cfg.apiToken ? maskToken(cfg.apiToken) : "",
    });
  } catch (error) {
    console.error("[ADMIN_SHIPPING_SETTINGS_GET]", error);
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
    const existing = readStoredShippingSettings();

    const incomingToken = typeof body.apiToken === "string" ? body.apiToken.trim() : "";
    const apiToken = incomingToken || existing.apiToken || process.env.DELHIVERY_API_TOKEN || "";
    const pickupLocation =
      typeof body.pickupLocation === "string"
        ? body.pickupLocation.trim()
        : existing.pickupLocation || "";
    const env: DelhiveryEnv =
      body.env === "production"
        ? "production"
        : body.env === "staging"
          ? "staging"
          : "demo";
    const defaultPhone =
      typeof body.defaultPhone === "string" && body.defaultPhone.trim()
        ? body.defaultPhone.trim()
        : existing.defaultPhone || "9999999999";

    if (env !== "demo" && !apiToken) {
      return NextResponse.json(
        { error: "Please provide your Delhivery API Token." },
        { status: 400 }
      );
    }

    // Save first, then verify live only when not in safe demo mode
    writeStoredShippingSettings({
      apiToken,
      pickupLocation,
      env,
      defaultPhone,
    });

    if (env !== "demo") {
      try {
        await checkDelhiveryServiceability("110001");
      } catch (verifyErr: any) {
        return NextResponse.json(
          {
            error: `Saved locally, but Delhivery verification failed: ${verifyErr?.message || "Invalid token"}`,
          },
          { status: 400 }
        );
      }
    }

    const cfg = getDelhiveryConfig();
    return NextResponse.json({
      success: true,
      configured: cfg.configured,
      env: cfg.env,
      pickupLocation: cfg.pickupLocation,
      defaultPhone: cfg.defaultPhone,
      hasToken: Boolean(cfg.apiToken),
      tokenMasked: cfg.apiToken ? maskToken(cfg.apiToken) : "",
    });
  } catch (error) {
    console.error("[ADMIN_SHIPPING_SETTINGS_POST]", error);
    return NextResponse.json({ error: "Failed to save Delhivery settings" }, { status: 500 });
  }
}
