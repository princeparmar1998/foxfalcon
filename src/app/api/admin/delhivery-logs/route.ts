import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { getDelhiveryLogs } from "@/lib/delhivery-logs";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = await getSessionOrJwt(req);
  if (!session || session.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ logs: getDelhiveryLogs() });
}
