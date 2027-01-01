import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { createNotification } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const notification = await createNotification({
      audience: "ADMIN",
      type: "SYSTEM",
      title: "Live Notification Active",
      message: `Real-time SSE stream delivered this alert at ${new Date().toLocaleTimeString("en-IN")}.`,
      link: "/admin",
    });

    if (!notification) {
      return NextResponse.json({ error: "Failed to create notification" }, { status: 500 });
    }

    return NextResponse.json({ success: true, notification });
  } catch (error) {
    console.error("[NOTIFICATIONS_TEST_POST]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
