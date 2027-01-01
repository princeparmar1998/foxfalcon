import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { db } from "@/lib/db";
import { pusherServer } from "@/lib/pusher";
import { createDelhiveryShipment, getDelhiveryConfig } from "@/lib/delhivery";
import { recordDelhiveryLog } from "@/lib/delhivery-logs";
import { sendUserOrderStatusEmail } from "@/lib/mail";
import { notifyOrderStatusChanged } from "@/lib/notifications";
import type { TrackingCheckpoint } from "@/lib/couriers";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { orderId, pickupLocation, weightGrams, phone } = await req.json();
    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    const order = await db.order.findUnique({
      where: { id: orderId },
      include: {
        user: { select: { name: true, email: true } },
        address: true,
        items: { include: { product: { select: { name: true } } } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (!order.address) {
      return NextResponse.json({ error: "Order has no shipping address" }, { status: 400 });
    }

    const totalQty = order.items.reduce((s, i) => s + i.quantity, 0);
    const desc = order.items.map((i) => i.product?.name || "Apparel").join(", ");

    const booked = await createDelhiveryShipment({
      orderId: order.id,
      customerName: order.user?.name || "Customer",
      phone,
      street: order.address.street,
      city: order.address.city,
      state: order.address.state,
      postalCode: order.address.postalCode,
      country: order.address.country,
      paymentMethod: order.paymentMethod,
      totalAmount: Number(order.totalAmount),
      codAmount:
        (order.paymentMethod || "").toUpperCase() === "PARTIAL_COD"
          ? Number(order.codBalance || 0)
          : undefined,
      productsDesc: desc,
      quantity: totalQty,
      weightGrams: Number(weightGrams) || 450,
      pickupLocation,
    });

    const existingHistory = Array.isArray(order.trackingHistory)
      ? (order.trackingHistory as unknown as TrackingCheckpoint[])
      : [];

    const nextHistory: TrackingCheckpoint[] = [
      ...existingHistory,
      {
        status: "PROCESSING",
        title: "Manifested with Delhivery",
        location: pickupLocation || "Knightos Pickup Warehouse",
        note: `AWB generated: ${booked.waybill}`,
        courierName: "Delhivery",
        timestamp: new Date().toISOString(),
      },
    ];

    const updated = await db.order.update({
      where: { id: order.id },
      data: {
        status: "PROCESSING",
        courierName: "Delhivery",
        trackingNumber: booked.waybill,
        trackingUrl: booked.trackingUrl,
        currentLocation: "Manifested • Awaiting Delhivery Pickup",
        trackingHistory: nextHistory as unknown as Prisma.InputJsonValue,
      },
    });

    if (pusherServer) {
      await pusherServer.trigger(`order-${order.id}`, "status-update", {
        status: updated.status,
        courierName: updated.courierName,
        trackingNumber: updated.trackingNumber,
        trackingUrl: updated.trackingUrl,
        currentLocation: updated.currentLocation,
        trackingHistory: nextHistory,
      });
    }

    recordDelhiveryLog({
      action: "BOOK_AWB",
      env: getDelhiveryConfig().env,
      status: "SUCCESS",
      ref: `${order.id} -> ${booked.waybill}`,
      summary: `Booked with ${booked.courierName} (AWB: ${booked.waybill})`,
    });

    // Notify customer non-blockingly with AWB & tracking link
    sendUserOrderStatusEmail(order.id, updated.status).catch((err) => {
      console.error("[DELHIVERY_SHIP_MAIL_ERROR]", err);
    });
    notifyOrderStatusChanged({
      orderId: order.id,
      customerUserId: order.userId,
      status: updated.status,
      courierName: updated.courierName,
      trackingNumber: updated.trackingNumber,
      location: updated.currentLocation,
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      waybill: booked.waybill,
      trackingUrl: booked.trackingUrl,
      order: updated,
    });
  } catch (error: any) {
    console.error("[DELHIVERY_SHIP_ERROR]", error);
    return NextResponse.json(
      { error: error?.message || "Failed to book Delhivery shipment" },
      { status: 400 }
    );
  }
}
