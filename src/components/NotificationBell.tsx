"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  ShoppingBag,
  Truck,
  AlertTriangle,
  Star,
  Info,
  X,
  Trash2,
  Radio,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNotifications, type AppNotification } from "@/hooks/use-notifications";
import { cn } from "@/lib/utils";
import { showToast } from "@/lib/toast";

interface NotificationBellProps {
  scope?: "all" | "admin";
  align?: "start" | "end";
  className?: string;
  showLabel?: boolean;
}

function getTypeMeta(type: AppNotification["type"]) {
  switch (type) {
    case "ORDER_PLACED":
      return {
        icon: ShoppingBag,
        className: "bg-primary/12 text-primary",
      };
    case "ORDER_STATUS":
      return {
        icon: Truck,
        className: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
      };
    case "LOW_STOCK":
      return {
        icon: AlertTriangle,
        className: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
      };
    case "NEW_REVIEW":
      return {
        icon: Star,
        className: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
      };
    default:
      return {
        icon: Info,
        className: "bg-foreground/10 text-foreground",
      };
  }
}

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

export function NotificationBell({
  scope = "all",
  align = "end",
  className,
  showLabel = false,
}: NotificationBellProps) {
  const router = useRouter();
  const {
    notifications,
    unreadCount,
    isLoading,
    isLive,
    isAdmin,
    enabled,
    markAsRead,
    markAllRead,
    removeNotification,
    clearAll,
    sendTestAlert,
  } = useNotifications(scope);

  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [testing, setTesting] = useState(false);

  if (!enabled) return null;

  const visibleItems =
    filter === "unread" ? notifications.filter((n) => !n.isRead) : notifications;

  const handleItemClick = async (item: AppNotification) => {
    if (!item.isRead) {
      void markAsRead(item.id);
    }
    setOpen(false);
    if (item.link) {
      router.push(item.link);
    }
  };

  const handleTest = async () => {
    try {
      setTesting(true);
      await sendTestAlert();
    } catch {
      showToast.error("Could not send test alert");
    } finally {
      setTesting(false);
    }
  };

  return (
    <div data-notification-bell={scope} className="inline-flex">
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
            title="Notifications"
            className={cn(
              "relative p-1.5 sm:p-2 text-foreground/75 hover:text-foreground transition-colors hover:scale-105 active:scale-95 focus:outline-none inline-flex items-center gap-2 rounded-lg",
              className
            )}
          >
            <Bell className="w-[17px] h-[17px] sm:w-[18px] sm:h-[18px] shrink-0" strokeWidth={1.75} />
            {showLabel && <span className="font-medium text-sm">Notifications</span>}
            {unreadCount > 0 && (
              <span
                className={cn(
                  "min-w-[15px] h-[15px] px-1 bg-primary text-primary-foreground text-[9px] font-black rounded-full flex items-center justify-center tabular-nums shadow-sm",
                  showLabel ? "ml-auto" : "absolute top-0.5 right-0.5 sm:top-1 sm:right-1"
                )}
              >
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align={align}
          sideOffset={8}
          className="w-[min(92vw,360px)] p-0 rounded-2xl border border-border/80 bg-background/97 backdrop-blur-xl shadow-2xl overflow-hidden z-[90]"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-border/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-tight text-foreground">
                Notifications
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider",
                  isLive
                    ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                    : "bg-amber-500/12 text-amber-600 dark:text-amber-400"
                )}
                title={isLive ? "Real-time SSE stream connected" : "Reconnecting live stream"}
              >
                <span
                  className={cn(
                    "w-1.5 h-1.5 rounded-full",
                    isLive ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                  )}
                />
                {isLive ? "Live" : "Sync"}
              </span>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="text-[11px] font-semibold text-primary hover:underline inline-flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          {/* Filter pills */}
          <div className="px-4 py-2 border-b border-border/40 flex items-center justify-between bg-muted/25">
            <div className="flex items-center gap-1">
              {(["all", "unread"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={cn(
                    "px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize transition-colors",
                    filter === tab
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab}
                  {tab === "unread" && unreadCount > 0 ? ` (${unreadCount})` : ""}
                </button>
              ))}
            </div>

            {isAdmin && (
              <button
                type="button"
                disabled={testing}
                onClick={() => void handleTest()}
                className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground hover:text-primary inline-flex items-center gap-1 disabled:opacity-50"
              >
                <Radio className="w-3 h-3" />
                {testing ? "Sending..." : "Test Alert"}
              </button>
            )}
          </div>

          {/* Notification List */}
          <div className="max-h-[340px] overflow-y-auto divide-y divide-border/40">
            {isLoading ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                Loading notifications...
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-muted/60 mx-auto flex items-center justify-center">
                  <Bell className="w-4 h-4 text-muted-foreground" />
                </div>
                <p className="text-xs font-semibold text-foreground">
                  {filter === "unread" ? "All caught up!" : "No notifications yet"}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Order updates and alerts will appear here in real time.
                </p>
              </div>
            ) : (
              visibleItems.map((item) => {
                const meta = getTypeMeta(item.type);
                const Icon = meta.icon;
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "group relative px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer",
                      item.isRead
                        ? "hover:bg-muted/40"
                        : "bg-primary/[0.045] hover:bg-primary/[0.08]"
                    )}
                    onClick={() => void handleItemClick(item)}
                  >
                    <div
                      className={cn(
                        "w-8 h-8 rounded-xl shrink-0 flex items-center justify-center mt-0.5",
                        meta.className
                      )}
                    >
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0 pr-5">
                      <div className="flex items-center gap-1.5">
                        {!item.isRead && (
                          <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                        )}
                        <p className="text-xs font-bold text-foreground truncate">
                          {item.title}
                        </p>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5 line-clamp-2">
                        {item.message}
                      </p>
                      <p className="text-[10px] text-muted-foreground/80 mt-1 tabular-nums">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    </div>

                    <button
                      type="button"
                      aria-label="Dismiss notification"
                      onClick={(e) => {
                        e.stopPropagation();
                        void removeNotification(item.id);
                      }}
                      className="absolute top-3 right-3 p-1 rounded-md text-muted-foreground/60 hover:text-foreground hover:bg-muted opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="px-4 py-2 border-t border-border/50 flex items-center justify-between bg-muted/20">
              <span className="text-[10px] text-muted-foreground">
                Real-time updates via SSE
              </span>
              <button
                type="button"
                onClick={() => void clearAll()}
                className="text-[11px] font-medium text-muted-foreground hover:text-destructive inline-flex items-center gap-1 transition-colors"
              >
                <Trash2 className="w-3 h-3" />
                Clear all
              </button>
            </div>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
