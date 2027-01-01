import { getSessionOrJwt } from "@/lib/jwt-auth";
import {
  getAdminChannel,
  getUserChannel,
  subscribeToNotificationChannel,
  type NotificationPayload,
} from "@/lib/notifications";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Real-time Server-Sent Events (SSE) stream for live notifications.
 * Zero extra dependencies, native EventSource auto-reconnect, works seamlessly
 * with Next.js 14 App Router (no custom Socket.IO server required).
 */
export async function GET(req: Request) {
  const session = await getSessionOrJwt(req);
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const userId = session.user.id;
  const isAdmin = session.user.role === "ADMIN";
  const encoder = new TextEncoder();

  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;

      const sendEvent = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          closed = true;
          cleanup?.();
        }
      };

      const sendComment = (comment: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`: ${comment}\n\n`));
        } catch {
          closed = true;
          cleanup?.();
        }
      };

      const onNotification = (payload: NotificationPayload) => {
        sendEvent("notification", payload);
      };

      const unsubscribers: Array<() => void> = [
        subscribeToNotificationChannel(getUserChannel(userId), onNotification),
      ];

      if (isAdmin) {
        unsubscribers.push(
          subscribeToNotificationChannel(getAdminChannel(), onNotification)
        );
      }

      // Send initial ready event
      sendEvent("connected", { ok: true, isAdmin });

      // Heartbeat every 25s to keep HTTP stream alive behind proxies/NATs
      const heartbeat = setInterval(() => {
        sendComment("keepalive");
      }, 25_000);

      cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribers.forEach((unsub) => unsub());
        try {
          controller.close();
        } catch {
          // Stream may already be closed by client disconnect
        }
      };

      req.signal.addEventListener("abort", () => {
        cleanup?.();
      });
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
