import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import {
  defaultTitleForStatus,
  resolveCourierTrackingUrl,
  type TrackingCheckpoint,
} from "@/lib/couriers";
import { fetchDelhiveryTracking, getDelhiveryConfig } from "@/lib/delhivery";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const query = (
      searchParams.get("orderId") ||
      searchParams.get("q") ||
      ""
    ).trim();

    if (!query || query.length < 4) {
      return NextResponse.json(
        { error: "Please enter a valid Order ID or AWB Tracking Number." },
        { status: 400 }
      );
    }

    const order = await db.order.findFirst({
      where: {
        OR: [{ id: query }, { trackingNumber: query }],
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                name: true,
                images: true,
              },
            },
          },
        },
        address: true,
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "No order found with that Order ID or Tracking Number." },
        { status: 404 }
      );
    }

    // Auto-sync live Delhivery tracking when order is in-flight (staging/production, throttled to 2 min)
    let activeOrder = order;
    const isFinalStatus = ["DELIVERED", "COMPLETED", "CANCELLED", "REJECTED"].includes(
      activeOrder.status
    );
    const dlvCfg = getDelhiveryConfig();
    const isStale = Date.now() - new Date(activeOrder.updatedAt).getTime() > 2 * 60 * 1000;
    const isDelhiveryOrder =
      Boolean(activeOrder.trackingNumber) &&
      (activeOrder.courierName || "").toLowerCase().includes("delhivery");

    if (
      !isFinalStatus &&
      isDelhiveryOrder &&
      isStale &&
      dlvCfg.env !== "demo" &&
      dlvCfg.configured
    ) {
      try {
        const live = await fetchDelhiveryTracking(activeOrder.trackingNumber!);
        const updated = await db.order.update({
          where: { id: activeOrder.id },
          data: {
            status: live.orderStatus as any,
            currentLocation: live.currentLocation,
            estimatedDelivery: live.estimatedDelivery
              ? new Date(live.estimatedDelivery)
              : activeOrder.estimatedDelivery,
            ...(live.checkpoints.length > 0
              ? { trackingHistory: live.checkpoints as unknown as Prisma.InputJsonValue }
              : {}),
          },
          include: {
            items: {
              include: {
                product: { select: { name: true, images: true } },
              },
            },
            address: true,
            user: { select: { name: true, email: true } },
          },
        });
        activeOrder = updated;
      } catch (syncErr) {
        console.warn("[TRACK_ORDER_AUTO_SYNC_SKIPPED]", syncErr);
      }
    }

    const session = await getSessionOrJwt(req).catch(() => null);
    const isOwnerOrAdmin =
      Boolean(session?.user?.id) &&
      (session!.user.id === activeOrder.userId || session!.user.role === "ADMIN");

    const storedHistory = Array.isArray(activeOrder.trackingHistory)
      ? (activeOrder.trackingHistory as unknown as TrackingCheckpoint[])
      : [];

    const fallbackHistory: TrackingCheckpoint[] =
      storedHistory.length > 0
        ? storedHistory
        : [
            {
              status: "PENDING",
              title: "Order Placed",
              location: "Knightos Store",
              note: "We have received your order and queued it for preparation.",
              timestamp: activeOrder.createdAt.toISOString(),
            },
            ...(activeOrder.status !== "PENDING"
              ? [
                  {
                    status: activeOrder.status,
                    title: defaultTitleForStatus(activeOrder.status, activeOrder.courierName),
                    location:
                      activeOrder.currentLocation ||
                      (activeOrder.status === "DELIVERED" || activeOrder.status === "COMPLETED"
                        ? `${activeOrder.address?.city || "Destination"}, ${activeOrder.address?.state || ""}`.trim()
                        : "Dispatch Facility"),
                    courierName: activeOrder.courierName || undefined,
                    timestamp: activeOrder.updatedAt.toISOString(),
                  },
                ]
              : []),
          ];

    const trackingUrl = resolveCourierTrackingUrl(
      activeOrder.courierName,
      activeOrder.trackingNumber,
      activeOrder.trackingUrl
    );

    const estimatedDelivery =
      activeOrder.estimatedDelivery ||
      new Date(activeOrder.createdAt.getTime() + 5 * 24 * 60 * 60 * 1000);

    return NextResponse.json({
      id: activeOrder.id,
      status: activeOrder.status,
      paymentMethod: activeOrder.paymentMethod,
      totalAmount: activeOrder.totalAmount,
      createdAt: activeOrder.createdAt,
      updatedAt: activeOrder.updatedAt,
      courierName: activeOrder.courierName || null,
      trackingNumber: activeOrder.trackingNumber || null,
      trackingUrl: trackingUrl || null,
      currentLocation:
        activeOrder.currentLocation ||
        (activeOrder.status === "PENDING"
          ? "Order Received • Warehouse Queue"
          : activeOrder.status === "PROCESSING"
            ? "Packing at Knightos Fulfillment Center"
            : activeOrder.status === "SHIPPED"
              ? "In Transit with Courier Partner"
              : activeOrder.status === "DELIVERED" || activeOrder.status === "COMPLETED"
                ? `Delivered (${activeOrder.address?.city || "Customer"})`
                : "Order Closed"),
      estimatedDelivery,
      trackingHistory: fallbackHistory,
      items: activeOrder.items,
      destinationSummary: activeOrder.address
        ? `${activeOrder.address.city}, ${activeOrder.address.state} - ${activeOrder.address.postalCode}`
        : null,
      // Only reveal full street address & email to authenticated owner or admin
      ...(isOwnerOrAdmin
        ? {
            address: activeOrder.address,
            user: activeOrder.user,
            isVerifiedOwner: true,
          }
        : {
            address: activeOrder.address
              ? {
                  city: activeOrder.address.city,
                  state: activeOrder.address.state,
                  postalCode: activeOrder.address.postalCode,
                  country: activeOrder.address.country,
                }
              : null,
            user: {
              name: activeOrder.user?.name || "Customer",
            },
            isVerifiedOwner: false,
          }),
    });
  } catch (error) {
    console.error("[TRACK_ORDER_GET]", error);
    return NextResponse.json(
      { error: "Unable to look up tracking details right now." },
      { status: 500 }
    );
  }
}
