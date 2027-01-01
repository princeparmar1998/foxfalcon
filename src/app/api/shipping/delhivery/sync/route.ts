import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { db } from "@/lib/db";
import { pusherServer } from "@/lib/pusher";
import { sendUserOrderStatusEmail } from "@/lib/mail";
import { notifyOrderStatusChanged } from "@/lib/notifications";
import { fetchDelhiveryTracking, getDelhiveryConfig } from "@/lib/delhivery";
import { recordDelhiveryLog } from "@/lib/delhivery-logs";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { orderId } = await req.json();
    const order = await db.order.findUnique({ where: { id: orderId } });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (!order.trackingNumber) {
      return NextResponse.json(
        { error: "This order has no Delhivery AWB tracking number yet." },
        { status: 400 }
      );
    }

    const live = await fetchDelhiveryTracking(order.trackingNumber);
    const updated = await db.order.update({
      where: { id: order.id },
      data: {
        status: live.orderStatus as any,
        courierName: "Delhivery",
        currentLocation: live.currentLocation,
        estimatedDelivery: live.estimatedDelivery ? new Date(live.estimatedDelivery) : order.estimatedDelivery,
        ...(live.checkpoints.length > 0
          ? { trackingHistory: live.checkpoints as unknown as Prisma.InputJsonValue }
          : {}),
      },
    });

    if (pusherServer) {
      await pusherServer.trigger(`order-${order.id}`, "status-update", {
        status: updated.status,
        courierName: "Delhivery",
        trackingNumber: updated.trackingNumber,
        currentLocation: updated.currentLocation,
        trackingHistory: live.checkpoints,
      });
    }

    recordDelhiveryLog({
      action: "SYNC_TRACK",
      env: getDelhiveryConfig().env,
      status: "SUCCESS",
      ref: order.trackingNumber,
      summary: `Synced ${live.currentStatusLabel} @ ${live.currentLocation} (${live.checkpoints.length} scans)`,
    });

    if (updated.status !== order.status) {
      sendUserOrderStatusEmail(order.id, updated.status).catch((err) => {
        console.error("[DELHIVERY_SYNC_MAIL_ERROR]", err);
      });
      notifyOrderStatusChanged({
        orderId: order.id,
        customerUserId: order.userId,
        status: updated.status,
        courierName: "Delhivery",
        trackingNumber: updated.trackingNumber,
        location: live.currentLocation,
      }).catch(() => {});
    }

    return NextResponse.json({ success: true, live, order: updated });
  } catch (error: any) {
    console.error("[DELHIVERY_SYNC_ERROR]", error);
    return NextResponse.json(
      { error: error?.message || "Failed to sync Delhivery tracking" },
      { status: 400 }
    );
  }
}
