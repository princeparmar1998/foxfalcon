import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { db } from "@/lib/db";
import { pusherServer } from "@/lib/pusher";
import { sendUserOrderStatusEmail } from "@/lib/mail";
import { notifyOrderStatusChanged } from "@/lib/notifications";
import { restoreOrderStock } from "@/lib/stock";
import {
  defaultTitleForStatus,
  resolveCourierTrackingUrl,
  type TrackingCheckpoint,
} from "@/lib/couriers";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSessionOrJwt(req);

    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const {
      status,
      courierName,
      trackingNumber,
      trackingUrl,
      currentLocation,
      estimatedDelivery,
      trackingNote,
      addCheckpoint,
    } = body;

    const existingOrder = await db.order.findUnique({
      where: { id: params.id },
    });

    if (!existingOrder) {
      return new NextResponse("Order not found", { status: 404 });
    }

    const nextStatus = status || existingOrder.status;

    if (nextStatus === "REJECTED") {
      const method = (existingOrder.paymentMethod || "").toUpperCase();
      const isPrepaid =
        Boolean(existingOrder.stripeSessionId) || (method !== "" && method !== "COD");
      if (!isPrepaid) {
        return new NextResponse("Only prepaid orders can be marked as rejected", {
          status: 400,
        });
      }
    }

    const nextCourier =
      courierName !== undefined ? (courierName || null) : existingOrder.courierName;
    const nextAwb =
      trackingNumber !== undefined ? (trackingNumber || null) : existingOrder.trackingNumber;
    const resolvedUrl = resolveCourierTrackingUrl(
      nextCourier,
      nextAwb,
      trackingUrl !== undefined ? trackingUrl : existingOrder.trackingUrl
    );
    const nextLocation =
      currentLocation !== undefined
        ? (currentLocation || null)
        : existingOrder.currentLocation;

    const existingHistory = Array.isArray(existingOrder.trackingHistory)
      ? (existingOrder.trackingHistory as unknown as TrackingCheckpoint[])
      : [
          {
            status: "PENDING",
            title: "Order Placed",
            location: "Knightos Store",
            timestamp: existingOrder.createdAt.toISOString(),
          },
        ];

    const shouldAppendCheckpoint =
      Boolean(addCheckpoint) ||
      nextStatus !== existingOrder.status ||
      (Boolean(trackingNote) && String(trackingNote).trim().length > 0) ||
      (Boolean(currentLocation) && currentLocation !== existingOrder.currentLocation) ||
      (Boolean(nextAwb) && nextAwb !== existingOrder.trackingNumber);

    const updatedHistory: TrackingCheckpoint[] = shouldAppendCheckpoint
      ? [
          ...existingHistory,
          {
            status: nextStatus,
            title: defaultTitleForStatus(nextStatus, nextCourier),
            location:
              (nextLocation && nextLocation.trim()) ||
              (nextCourier ? `${nextCourier} Hub` : "Knightos Fulfillment Center"),
            ...(trackingNote ? { note: String(trackingNote).trim() } : {}),
            ...(nextCourier ? { courierName: nextCourier } : {}),
            timestamp: new Date().toISOString(),
          },
        ]
      : existingHistory;

    const parsedEta =
      estimatedDelivery !== undefined
        ? estimatedDelivery
          ? new Date(estimatedDelivery)
          : null
        : existingOrder.estimatedDelivery;

    const order = await db.order.update({
      where: { id: params.id },
      data: {
        status: nextStatus,
        courierName: nextCourier,
        trackingNumber: nextAwb,
        trackingUrl: resolvedUrl || null,
        currentLocation: nextLocation,
        estimatedDelivery: parsedEta,
        trackingHistory: updatedHistory as unknown as Prisma.InputJsonValue,
      },
    });

    // Automatically restore stock once if order is REJECTED or CANCELLED
    let stockRestoreResult = { restored: false, count: 0 };
    if (nextStatus === "REJECTED" || nextStatus === "CANCELLED") {
      stockRestoreResult = await restoreOrderStock(order.id).catch((err) => {
        console.error("[STOCK_RESTORE_ERROR]", err);
        return { restored: false, count: 0 };
      });
    }

    // Trigger live Pusher update for users watching /track-order or /orders
    if (pusherServer) {
      await pusherServer.trigger(`order-${params.id}`, "status-update", {
        status: nextStatus,
        courierName: order.courierName,
        trackingNumber: order.trackingNumber,
        trackingUrl: order.trackingUrl,
        currentLocation: order.currentLocation,
        trackingHistory: updatedHistory,
      });
    }

    // Send SMTP email + real-time in-app notification to customer on status/tracking change
    if (nextStatus !== existingOrder.status || shouldAppendCheckpoint) {
      await Promise.allSettled([
        sendUserOrderStatusEmail(order.id, nextStatus),
        notifyOrderStatusChanged({
          orderId: order.id,
          customerUserId: existingOrder.userId,
          status: nextStatus,
          courierName: order.courierName,
          trackingNumber: order.trackingNumber,
          location: order.currentLocation,
        }),
      ]).then((results) => {
        if (results[0].status === "rejected") {
          console.error("[USER_MAIL_ERROR]", results[0].reason);
        }
      });
    }

    return NextResponse.json({
      ...order,
      stockRestoredCount: stockRestoreResult.count,
    });
  } catch (error) {
    console.error("[ORDER_PATCH]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
