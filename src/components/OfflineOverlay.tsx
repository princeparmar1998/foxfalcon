"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { WifiOff, Wifi } from "lucide-react";
import { cn } from "@/lib/utils";
import { KnightosRunnerGame } from "@/components/KnightosRunnerGame";

export function OfflineOverlay() {
  const [isOffline, setIsOffline] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [justReconnected, setJustReconnected] = useState(false);
  const reconnectTimerRef = useRef<number | null>(null);

  const showReconnectedBanner = useCallback(() => {
    setJustReconnected(true);
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
    }
    reconnectTimerRef.current = window.setTimeout(() => {
      setJustReconnected(false);
      reconnectTimerRef.current = null;
    }, 2800);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOffline(!navigator.onLine);

    const handleOffline = () => {
      setJustReconnected(false);
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      setIsOffline(true);
    };

    const handleOnline = () => {
      setIsOffline(false);
      setIsPlaying(false);
      showReconnectedBanner();
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
    };
  }, [showReconnectedBanner]);

  // Lock page scroll while offline so the underlying website stays disabled
  useEffect(() => {
    if (!isOffline) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOffline]);

  const handleRetry = useCallback(async () => {
    if (isChecking) return;
    setIsChecking(true);
    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`/favicon.ico?ping=${Date.now()}`, {
        method: "HEAD",
        cache: "no-store",
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);
      if (res.ok || res.status < 500) {
        setIsOffline(false);
        setIsPlaying(false);
        showReconnectedBanner();
      }
    } catch {
      setIsOffline(true);
    } finally {
      setIsChecking(false);
    }
  }, [isChecking, showReconnectedBanner]);

  return (
    <>
      {/* Full-Screen Frosted Glass Offline Mode */}
      {isOffline && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-live="assertive"
          aria-labelledby="offline-title"
          aria-describedby="offline-desc"
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center p-4 select-none cursor-not-allowed"
          style={{
            background: "rgba(15, 16, 20, 0.34)",
            backdropFilter: "blur(6px) grayscale(45%)",
            WebkitBackdropFilter: "blur(6px) grayscale(45%)",
          }}
        >
          {/* Subtle glassy top offline badge */}
          <div
            className="fixed top-4 left-1/2 -translate-x-1/2 inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/85 shadow-lg pointer-events-none"
            style={{
              background: "rgba(38, 38, 42, 0.42)",
              backdropFilter: "blur(18px)",
              WebkitBackdropFilter: "blur(18px)",
            }}
          >
            <WifiOff className="w-3 h-3 text-white/80" />
            <span>Offline</span>
          </div>

          {/* Translucent iOS-Style Frosted Glass Modal Card */}
          <div
            className={cn(
              "cursor-default w-full rounded-[28px] border border-white/20 p-6 sm:p-7 text-left shadow-[0_24px_60px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-300",
              isPlaying ? "max-w-[540px]" : "max-w-[330px]"
            )}
            style={{
              background:
                "linear-gradient(155deg, rgba(64, 64, 68, 0.56) 0%, rgba(44, 44, 48, 0.48) 100%)",
              backdropFilter: "blur(28px) saturate(165%)",
              WebkitBackdropFilter: "blur(28px) saturate(165%)",
            }}
          >
            {!isPlaying ? (
              <div className="space-y-6">
                {/* Translucent descriptive text over frosted glass */}
                <div className="space-y-2.5">
                  <h2
                    id="offline-title"
                    className="text-[19px] font-bold tracking-tight text-white/90"
                  >
                    Offline Mode
                  </h2>
                  <p
                    id="offline-desc"
                    className="text-[13.5px] leading-[1.45] text-white/70 font-normal"
                  >
                    Bad internet connection? No problem. Your screen is paused
                    while you&apos;re offline — tap{" "}
                    <span className="font-semibold text-white/90">Play</span> to
                    enjoy the Knightos runner game until your connection is back
                    on a stable network.
                  </p>
                </div>

                {/* Matching pill-shaped frosted glass buttons */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleRetry}
                    disabled={isChecking}
                    className="flex-1 h-11 rounded-full border border-white/15 bg-white/15 hover:bg-white/25 active:scale-[0.98] text-[14px] font-semibold text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-all disabled:opacity-60"
                  >
                    {isChecking ? "Checking..." : "Retry"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlaying(true)}
                    className="flex-1 h-11 rounded-full border border-white/22 bg-white/22 hover:bg-white/32 active:scale-[0.98] text-[14px] font-semibold text-white/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.24)] transition-all"
                  >
                    Play
                  </button>
                </div>
              </div>
            ) : (
              <KnightosRunnerGame
                onBack={() => setIsPlaying(false)}
                onRetryConnection={handleRetry}
                isChecking={isChecking}
              />
            )}
          </div>
        </div>
      )}

      {/* Brief "Back Online" Glassy Pill */}
      {!isOffline && justReconnected && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-10 left-1/2 -translate-x-1/2 z-[9999] inline-flex items-center gap-2 rounded-full border border-emerald-300/35 bg-emerald-600/80 backdrop-blur-xl text-white px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] shadow-xl animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <Wifi className="w-3.5 h-3.5" />
          <span>Back Online</span>
        </div>
      )}
    </>
  );
}
