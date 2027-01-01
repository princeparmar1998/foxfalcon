import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { pusherServer } from "@/lib/pusher";
import { sendUserOrderStatusEmail } from "@/lib/mail";
import { notifyOrderStatusChanged } from "@/lib/notifications";
import { restoreOrderStock } from "@/lib/stock";
import { getDelhiveryConfig, mapDelhiveryStatusToOrderStatus } from "@/lib/delhivery";
import { recordDelhiveryLog } from "@/lib/delhivery-logs";
import type { TrackingCheckpoint } from "@/lib/couriers";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const shipment = body?.Shipment || body?.data?.Shipment || body;
    const waybill = String(shipment?.AWB || shipment?.waybill || "").trim();

    if (!waybill) {
      return NextResponse.json({ error: "Missing AWB/waybill" }, { status: 400 });
    }

    const order = await db.order.findFirst({
      where: { trackingNumber: waybill },
    });
    if (!order) {
      return NextResponse.json({ received: true, matched: false });
    }

    const statusObj = shipment?.Status || {};
    const statusText = statusObj?.Status || shipment?.status || "In Transit";
    const location = statusObj?.StatusLocation || shipment?.location || "Delhivery Hub";
    const note = statusObj?.Instructions || shipment?.remarks || undefined;
    const mappedStatus = mapDelhiveryStatusToOrderStatus(statusText);

    const existingHistory = Array.isArray(order.trackingHistory)
      ? (order.trackingHistory as unknown as TrackingCheckpoint[])
      : [];

    const eventTs = statusObj?.StatusDateTime
      ? new Date(statusObj.StatusDateTime).toISOString()
      : new Date().toISOString();

    const isDuplicate = existingHistory.some(
      (ev) =>
        ev.title === statusText &&
        ev.location === location &&
        ev.timestamp === eventTs
    );

    const nextHistory: TrackingCheckpoint[] = isDuplicate
      ? existingHistory
      : [
          ...existingHistory,
          {
            status: mappedStatus,
            title: statusText,
            location,
            ...(note ? { note } : {}),
            courierName: "Delhivery",
            timestamp: eventTs,
          },
        ];

    const updated = await db.order.update({
      where: { id: order.id },
      data: {
        status: mappedStatus as any,
        courierName: "Delhivery",
        currentLocation: location,
        trackingHistory: nextHistory as unknown as Prisma.InputJsonValue,
      },
    });

    if (pusherServer) {
      await pusherServer.trigger(`order-${order.id}`, "status-update", {
        status: updated.status,
        courierName: "Delhivery",
        trackingNumber: updated.trackingNumber,
        currentLocation: updated.currentLocation,
        trackingHistory: nextHistory,
      });
    }

    recordDelhiveryLog({
      action: "WEBHOOK",
      env: getDelhiveryConfig().env,
      status: "SUCCESS",
      ref: waybill,
      summary: `${statusText} @ ${location} -> order ${order.id} set to ${updated.status}`,
    });

    if (updated.status === "CANCELLED" || updated.status === "REJECTED") {
      await restoreOrderStock(order.id).catch((err) => {
        console.error("[DELHIVERY_STOCK_RESTORE_ERROR]", err);
      });
    }

    if (updated.status !== order.status) {
      sendUserOrderStatusEmail(order.id, updated.status).catch((err) => {
        console.error("[DELHIVERY_WEBHOOK_MAIL_ERROR]", err);
      });
      notifyOrderStatusChanged({
        orderId: order.id,
        customerUserId: order.userId,
        status: updated.status,
        courierName: "Delhivery",
        trackingNumber: updated.trackingNumber,
        location,
      }).catch(() => {});
    }

    return NextResponse.json({ received: true, matched: true, status: updated.status });
  } catch (error) {
    console.error("[DELHIVERY_WEBHOOK_ERROR]", error);
    return NextResponse.json({ error: "Webhook failed" }, { status: 500 });
  }
}
