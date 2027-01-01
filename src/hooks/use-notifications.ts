"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { pusherClient } from "@/lib/pusher-client";
import { queryKeys } from "@/hooks/use-queries";

export interface AppNotification {
  id: string;
  userId: string | null;
  audience: "USER" | "ADMIN";
  type: "ORDER_PLACED" | "ORDER_STATUS" | "LOW_STOCK" | "NEW_REVIEW" | "SYSTEM";
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  metadata?: unknown;
  createdAt: string;
}

interface NotificationsResponse {
  notifications: AppNotification[];
  unreadCount: number;
}

export function getNotificationsQueryKey(scope: "all" | "admin" = "all") {
  return ["notifications", scope] as const;
}

export function useNotifications(scope: "all" | "admin" = "all") {
  const { data: session, status } = useSession();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [isLive, setIsLive] = useState(false);
  const seenIdsRef = useRef<Set<string>>(new Set());

  const userId = session?.user?.id;
  const isAdmin = session?.user?.role === "ADMIN";
  const enabled = status === "authenticated" && Boolean(userId);
  const queryKey = getNotificationsQueryKey(scope);

  const query = useQuery<NotificationsResponse>({
    queryKey,
    enabled,
    staleTime: 30_000,
    queryFn: async () => {
      const qs = scope === "admin" ? "?scope=admin&limit=30" : "?limit=25";
      const res = await fetch(`/api/notifications${qs}`, { cache: "no-store" });
      if (!res.ok) return { notifications: [], unreadCount: 0 };
      const data = await res.json();
      const list: AppNotification[] = Array.isArray(data?.notifications)
        ? data.notifications
        : [];
      for (const n of list) seenIdsRef.current.add(n.id);
      return {
        notifications: list,
        unreadCount: Number(data?.unreadCount) || 0,
      };
    },
  });

  const handleIncoming = useCallback(
    (payload: AppNotification) => {
      if (!payload?.id) return;
      if (scope === "admin" && payload.audience !== "ADMIN") return;
      if (seenIdsRef.current.has(payload.id)) return;
      seenIdsRef.current.add(payload.id);

      // Update BOTH caches ("all" and "admin") if mounted so badges stay synced
      for (const targetScope of ["all", "admin"] as const) {
        if (targetScope === "admin" && payload.audience !== "ADMIN") continue;
        queryClient.setQueryData<NotificationsResponse>(
          getNotificationsQueryKey(targetScope),
          (old) => {
            if (!old) {
              return { notifications: [payload], unreadCount: payload.isRead ? 0 : 1 };
            }
            if (old.notifications.some((n) => n.id === payload.id)) return old;
            return {
              notifications: [payload, ...old.notifications].slice(0, 30),
              unreadCount: old.unreadCount + (payload.isRead ? 0 : 1),
            };
          }
        );
      }

      // Sync TanStack Query domain caches live when key events arrive
      if (payload.type === "ORDER_PLACED") {
        void queryClient.invalidateQueries({ queryKey: queryKeys.admin.orders });
        void queryClient.invalidateQueries({ queryKey: queryKeys.admin.stats });
      } else if (payload.type === "NEW_REVIEW") {
        void queryClient.invalidateQueries({ queryKey: queryKeys.admin.reviews });
      } else if (payload.type === "LOW_STOCK") {
        void queryClient.invalidateQueries({ queryKey: queryKeys.admin.productsAll });
        void queryClient.invalidateQueries({ queryKey: queryKeys.admin.stats });
      }

      // Pop sleek real-time toast only from primary scope ("all" or admin if that's the only listener)
      if (scope === "all" || !document.querySelector('[data-notification-bell="all"]')) {
        toast(payload.title, {
          description: payload.message,
          duration: 5000,
          action: payload.link
            ? {
                label: "View",
                onClick: () => router.push(payload.link!),
              }
            : undefined,
        });
      }
    },
    [queryClient, router, scope]
  );

  // Real-time Server-Sent Events (SSE) subscription — zero extra deps, auto-reconnects
  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      setIsLive(false);
      return;
    }

    const source = new EventSource("/api/notifications/stream");

    source.addEventListener("connected", () => {
      setIsLive(true);
    });

    source.addEventListener("notification", (evt) => {
      try {
        const data = JSON.parse((evt as MessageEvent).data) as AppNotification;
        handleIncoming(data);
      } catch {
        // Ignore malformed frame
      }
    });

    source.onerror = () => {
      setIsLive(false);
    };

    // Optional Pusher fallback/upgrade for multi-instance serverless hosting
    const channels: string[] = [];
    if (pusherClient && userId) {
      const userChName = `notifications-user-${userId}`;
      const userCh = pusherClient.subscribe(userChName);
      userCh.bind("new-notification", handleIncoming);
      channels.push(userChName);

      if (isAdmin) {
        const adminChName = "notifications-admin";
        const adminCh = pusherClient.subscribe(adminChName);
        adminCh.bind("new-notification", handleIncoming);
        channels.push(adminChName);
      }
    }

    return () => {
      source.close();
      setIsLive(false);
      if (pusherClient) {
        for (const chName of channels) {
          pusherClient.unsubscribe(chName);
        }
      }
    };
  }, [enabled, handleIncoming, isAdmin, userId]);

  const markAsRead = useCallback(
    async (id: string) => {
      // Optimistic cache update
      for (const s of ["all", "admin"] as const) {
        queryClient.setQueryData<NotificationsResponse>(
          getNotificationsQueryKey(s),
          (old) => {
            if (!old) return old;
            let dec = 0;
            const next = old.notifications.map((n) => {
              if (n.id === id && !n.isRead) {
                dec = 1;
                return { ...n, isRead: true };
              }
              return n;
            });
            return {
              notifications: next,
              unreadCount: Math.max(0, old.unreadCount - dec),
            };
          }
        );
      }
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      }).catch(() => {});
    },
    [queryClient]
  );

  const markAllRead = useCallback(async () => {
    for (const s of ["all", "admin"] as const) {
      if (scope === "admin" && s !== "admin") continue;
      queryClient.setQueryData<NotificationsResponse>(
        getNotificationsQueryKey(s),
        (old) => {
          if (!old) return old;
          return {
            notifications: old.notifications.map((n) => ({ ...n, isRead: true })),
            unreadCount: 0,
          };
        }
      );
    }
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true, scope }),
    }).catch(() => {});
  }, [queryClient, scope]);

  const removeNotification = useCallback(
    async (id: string) => {
      for (const s of ["all", "admin"] as const) {
        queryClient.setQueryData<NotificationsResponse>(
          getNotificationsQueryKey(s),
          (old) => {
            if (!old) return old;
            const target = old.notifications.find((n) => n.id === id);
            return {
              notifications: old.notifications.filter((n) => n.id !== id),
              unreadCount: Math.max(
                0,
                old.unreadCount - (target && !target.isRead ? 1 : 0)
              ),
            };
          }
        );
      }
      await fetch(`/api/notifications?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      }).catch(() => {});
    },
    [queryClient]
  );

  const clearAll = useCallback(async () => {
    queryClient.setQueryData<NotificationsResponse>(queryKey, {
      notifications: [],
      unreadCount: 0,
    });
    const qs = scope === "admin" ? "?clearAll=true&scope=admin" : "?clearAll=true";
    await fetch(`/api/notifications${qs}`, { method: "DELETE" }).catch(() => {});
  }, [queryClient, queryKey, scope]);

  const sendTestAlert = useCallback(async () => {
    const res = await fetch("/api/notifications/test", { method: "POST" });
    if (!res.ok) throw new Error("Failed to send test alert");
    return res.json();
  }, []);

  return {
    notifications: query.data?.notifications ?? [],
    unreadCount: query.data?.unreadCount ?? 0,
    isLoading: query.isLoading,
    isLive,
    isAdmin,
    enabled,
    markAsRead,
    markAllRead,
    removeNotification,
    clearAll,
    sendTestAlert,
    refetch: query.refetch,
  };
}
