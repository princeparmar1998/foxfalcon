import { NextResponse } from "next/server";
import { checkDelhiveryServiceability, getDelhiveryConfig } from "@/lib/delhivery";
import { recordDelhiveryLog } from "@/lib/delhivery-logs";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const pin = searchParams.get("pin") || "";
  const cfg = getDelhiveryConfig();
  try {
    const result = await checkDelhiveryServiceability(pin);
    recordDelhiveryLog({
      action: "SERVICEABILITY",
      env: cfg.env,
      status: "SUCCESS",
      ref: result.pin,
      summary: `serviceable=${result.serviceable}, prepaid=${result.prepaid}, cod=${result.cod}`,
    });
    return NextResponse.json(result);
  } catch (error: any) {
    recordDelhiveryLog({
      action: "SERVICEABILITY",
      env: cfg.env,
      status: "ERROR",
      ref: pin,
      summary: error?.message || "Serviceability check failed",
    });
    return NextResponse.json(
      { error: error?.message || "Serviceability check failed" },
      { status: 400 }
    );
  }
}
