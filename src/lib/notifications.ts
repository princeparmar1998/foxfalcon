import { EventEmitter } from "events";
import type { NotificationAudience, NotificationType, Prisma } from "@prisma/client";
import { db } from "./db";
import { pusherServer } from "./pusher";

export interface NotificationPayload {
  id: string;
  userId: string | null;
  audience: NotificationAudience;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  metadata: unknown;
  createdAt: string;
}

export interface CreateNotificationInput {
  userId?: string | null;
  audience?: NotificationAudience;
  type?: NotificationType;
  title: string;
  message: string;
  link?: string | null;
  metadata?: Prisma.InputJsonValue;
}

// Persist singleton bus on globalThis so Next.js HMR & route workers share events
declare global {
  // eslint-disable-next-line no-var
  var __knightosNotificationBus: EventEmitter | undefined;
}

const bus: EventEmitter =
  globalThis.__knightosNotificationBus ||
  (() => {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(200);
    return emitter;
  })();

globalThis.__knightosNotificationBus = bus;

export function getAdminChannel(): string {
  return "admin";
}

export function getUserChannel(userId: string): string {
  return `user:${userId}`;
}

export function subscribeToNotificationChannel(
  channel: string,
  listener: (payload: NotificationPayload) => void
): () => void {
  bus.on(channel, listener);
  return () => {
    bus.off(channel, listener);
  };
}

function serializeNotification(row: {
  id: string;
  userId: string | null;
  audience: NotificationAudience;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  metadata: unknown;
  createdAt: Date | string;
}): NotificationPayload {
  return {
    id: row.id,
    userId: row.userId,
    audience: row.audience,
    type: row.type,
    title: row.title,
    message: row.message,
    link: row.link,
    isRead: row.isRead,
    metadata: row.metadata ?? null,
    createdAt:
      typeof row.createdAt === "string"
        ? row.createdAt
        : row.createdAt.toISOString(),
  };
}

/**
 * Persists a notification to Postgres, emits immediately over the in-memory SSE bus,
 * and broadcasts over Pusher if configured (for multi-instance serverless deployments).
 * Never throws so core order/checkout flows remain safe.
 */
export async function createNotification(
  input: CreateNotificationInput
): Promise<NotificationPayload | null> {
  try {
    const audience: NotificationAudience = input.audience || "USER";
    const row = await db.notification.create({
      data: {
        userId: input.userId ?? null,
        audience,
        type: input.type || "SYSTEM",
        title: input.title,
        message: input.message,
        link: input.link ?? null,
        metadata: input.metadata,
      },
    });

    const payload = serializeNotification(row);

    if (audience === "ADMIN") {
      bus.emit(getAdminChannel(), payload);
      if (pusherServer) {
        pusherServer
          .trigger("notifications-admin", "new-notification", payload)
          .catch((err) => console.error("[PUSHER_NOTIFY_ADMIN]", err));
      }
    } else if (payload.userId) {
      bus.emit(getUserChannel(payload.userId), payload);
      if (pusherServer) {
        pusherServer
          .trigger(`notifications-user-${payload.userId}`, "new-notification", payload)
          .catch((err) => console.error("[PUSHER_NOTIFY_USER]", err));
      }
    }

    return payload;
  } catch (err) {
    console.error("[NOTIFICATION_CREATE_ERROR]", err);
    return null;
  }
}

/* ------------------------------------------------------------------
 * Domain Notification Helpers
 * ------------------------------------------------------------------ */

export async function notifyOrderPlaced(params: {
  orderId: string;
  customerUserId: string;
  customerName?: string | null;
  totalAmount: number;
  paymentMethod: string;
}) {
  const shortId = params.orderId.slice(-8).toUpperCase();
  const formattedTotal = `₹${Number(params.totalAmount).toLocaleString("en-IN")}`;
  const customerLabel = params.customerName?.trim() || "A customer";

  await Promise.allSettled([
    // Admin alert
    createNotification({
      audience: "ADMIN",
      type: "ORDER_PLACED",
      title: `New Order #${shortId}`,
      message: `${customerLabel} placed a ${params.paymentMethod} order worth ${formattedTotal}.`,
      link: `/admin/orders?search=${encodeURIComponent(params.orderId)}`,
      metadata: { orderId: params.orderId, totalAmount: params.totalAmount, paymentMethod: params.paymentMethod },
    }),
    // Customer confirmation
    createNotification({
      userId: params.customerUserId,
      audience: "USER",
      type: "ORDER_STATUS",
      title: `Order #${shortId} Confirmed`,
      message: `We received your ${params.paymentMethod} order (${formattedTotal}). We'll notify you as soon as it ships!`,
      link: `/track-order?orderId=${encodeURIComponent(params.orderId)}`,
      metadata: { orderId: params.orderId, status: "PENDING" },
    }),
  ]);
}

export async function notifyOrderStatusChanged(params: {
  orderId: string;
  customerUserId: string;
  status: string;
  courierName?: string | null;
  trackingNumber?: string | null;
  location?: string | null;
}) {
  const shortId = params.orderId.slice(-8).toUpperCase();
  const statusLabel = params.status.replace(/_/g, " ");
  const extraParts: string[] = [];
  if (params.courierName) extraParts.push(params.courierName);
  if (params.trackingNumber) extraParts.push(`AWB: ${params.trackingNumber}`);
  if (params.location) extraParts.push(params.location);

  await createNotification({
    userId: params.customerUserId,
    audience: "USER",
    type: "ORDER_STATUS",
    title: `Order #${shortId} → ${statusLabel}`,
    message:
      extraParts.length > 0
        ? `Your order status is now ${statusLabel} (${extraParts.join(" • ")}).`
        : `Your order status has been updated to ${statusLabel}.`,
    link: `/track-order?orderId=${encodeURIComponent(params.orderId)}`,
    metadata: {
      orderId: params.orderId,
      status: params.status,
      courierName: params.courierName ?? null,
      trackingNumber: params.trackingNumber ?? null,
    },
  });
}

export async function notifyLowStock(params: {
  productId: string;
  productName: string;
  size?: string | null;
  color?: string | null;
  remainingQty: number;
}) {
  const variant = [params.size, params.color].filter(Boolean).join(" / ");
  await createNotification({
    audience: "ADMIN",
    type: "LOW_STOCK",
    title: params.remainingQty <= 0 ? "Out of Stock Alert" : "Low Stock Alert",
    message: `${params.productName}${variant ? ` (${variant})` : ""} has ${Math.max(0, params.remainingQty)} unit(s) left.`,
    link: "/admin/stock",
    metadata: {
      productId: params.productId,
      size: params.size ?? null,
      color: params.color ?? null,
      remainingQty: params.remainingQty,
    },
  });
}

export async function notifyNewReview(params: {
  productId: string;
  productName: string;
  rating: number;
  reviewerName?: string | null;
}) {
  const reviewer = params.reviewerName?.trim() || "A shopper";
  await createNotification({
    audience: "ADMIN",
    type: "NEW_REVIEW",
    title: `New ${params.rating}★ Review`,
    message: `${reviewer} reviewed "${params.productName}".`,
    link: "/admin/reviews",
    metadata: { productId: params.productId, rating: params.rating },
  });
}
