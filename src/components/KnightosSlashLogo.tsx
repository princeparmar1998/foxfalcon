"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface GlintMote {
  left: string;
  top: string;
  size: string;
  tx: string;
  ty: string;
  delay: string;
}

interface KnightosSlashLogoProps {
  className?: string;
}

const SLASH_DURATION_MS = 1340;
const INITIAL_AUTO_PLAY_MS = 650;
const AMBIENT_REPLAY_MS = 7200;

// Deterministic pre-computed glint motes along the diagonal cut line
// Eliminates mid-animation React re-renders, Math.random(), and DOM churn
const GLINT_MOTES: readonly GlintMote[] = [
  { left: "11%", top: "64%", size: "2.4px", tx: "18px", ty: "-12px", delay: "0.18s" },
  { left: "18%", top: "62%", size: "3.2px", tx: "26px", ty: "-18px", delay: "0.19s" },
  { left: "26%", top: "57%", size: "2.2px", tx: "15px", ty: "-8px", delay: "0.21s" },
  { left: "33%", top: "55%", size: "3.8px", tx: "32px", ty: "-20px", delay: "0.22s" },
  { left: "41%", top: "52%", size: "2.6px", tx: "21px", ty: "-10px", delay: "0.23s" },
  { left: "49%", top: "49%", size: "4.1px", tx: "36px", ty: "-22px", delay: "0.24s" },
  { left: "56%", top: "46%", size: "2.5px", tx: "19px", ty: "-7px", delay: "0.25s" },
  { left: "64%", top: "43%", size: "3.4px", tx: "28px", ty: "-19px", delay: "0.27s" },
  { left: "72%", top: "40%", size: "2.3px", tx: "16px", ty: "-14px", delay: "0.28s" },
  { left: "80%", top: "38%", size: "3.6px", tx: "30px", ty: "-15px", delay: "0.29s" },
  { left: "87%", top: "35%", size: "2.4px", tx: "22px", ty: "-11px", delay: "0.31s" },
  { left: "92%", top: "33%", size: "2.8px", tx: "25px", ty: "-17px", delay: "0.32s" },
];

export function KnightosSlashLogo({ className }: KnightosSlashLogoProps) {
  const [isSlashing, setIsSlashing] = useState(false);

  const isSlashingRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);

  const triggerSlash = useCallback(() => {
    if (isSlashingRef.current) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    isSlashingRef.current = true;
    setIsSlashing(true);

    if (finishTimerRef.current !== null) {
      window.clearTimeout(finishTimerRef.current);
    }

    finishTimerRef.current = window.setTimeout(() => {
      setIsSlashing(false);
      isSlashingRef.current = false;
      finishTimerRef.current = null;
    }, SLASH_DURATION_MS);
  }, []);

  // Auto-play once on mount + pause ambient timer automatically when tab is hidden
  useEffect(() => {
    let intervalId: number | null = null;

    const startAmbient = () => {
      if (intervalId !== null) return;
      intervalId = window.setInterval(triggerSlash, AMBIENT_REPLAY_MS);
    };

    const stopAmbient = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        startAmbient();
      } else {
        stopAmbient();
      }
    };

    const initialId = window.setTimeout(() => {
      if (document.visibilityState === "visible") {
        triggerSlash();
      }
    }, INITIAL_AUTO_PLAY_MS);

    if (document.visibilityState === "visible") {
      startAmbient();
    }

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.clearTimeout(initialId);
      stopAmbient();
      document.removeEventListener("visibilitychange", handleVisibility);
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, [triggerSlash]);

  return (
    <span
      className={cn(
        "knightos-logo-wrapper",
        isSlashing && "is-slashing",
        className
      )}
      onMouseEnter={triggerSlash}
      onFocus={triggerSlash}
      aria-label="KNIGHTOS"
    >
      {/* Realistic Brushed Dark-Steel Samurai SVG */}
      <svg
        className="knight-actor"
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="knSamuraiSteel"
            x1="22"
            y1="16"
            x2="72"
            y2="96"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#525862" />
            <stop offset="30%" stopColor="#22262c" />
            <stop offset="60%" stopColor="#373c45" />
            <stop offset="88%" stopColor="#14161a" />
            <stop offset="100%" stopColor="#0b0c0f" />
          </linearGradient>
          <linearGradient id="knSamuraiRim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e5e7eb" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#9ca3af" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#374151" stopOpacity="0.8" />
          </linearGradient>
          <linearGradient
            id="knHaoriCloth"
            x1="44"
            y1="38"
            x2="8"
            y2="106"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#2a2422" />
            <stop offset="55%" stopColor="#181617" />
            <stop offset="100%" stopColor="#0c0b0c" />
          </linearGradient>
          <linearGradient
            id="knKatanaBlade"
            x1="60"
            y1="34"
            x2="115"
            y2="30"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="28%" stopColor="#bae6fd" />
            <stop offset="58%" stopColor="#38bdf8" />
            <stop offset="84%" stopColor="#e0f2fe" />
            <stop offset="100%" stopColor="#0ea5e9" />
          </linearGradient>
          <linearGradient id="knAgedGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f5e6c8" />
            <stop offset="48%" stopColor="#c4a265" />
            <stop offset="100%" stopColor="#7c6238" />
          </linearGradient>
        </defs>

        {/* Flowing Dark Haori / Cloak */}
        <path
          d="M40 42 C24 50, 14 72, 10 98 C25 91, 38 83, 47 76 Z"
          fill="url(#knHaoriCloth)"
        />
        <path
          d="M35 46 C24 60, 18 76, 16 92"
          stroke="#3f3937"
          strokeWidth="0.75"
          strokeOpacity="0.65"
        />

        {/* Kabuto Shikoro (Layered Neck Guard) */}
        <path
          d="M33 34 C33 41, 45 45, 58 43 L62 47 C48 49, 34 45, 29 38 Z"
          fill="#181b20"
          stroke="url(#knSamuraiRim)"
          strokeWidth="0.65"
        />
        <path
          d="M36 31 C36 37, 46 40, 57 38 L59 42 C46 44, 36 40, 32 34 Z"
          fill="#23272e"
          stroke="url(#knSamuraiRim)"
          strokeWidth="0.6"
        />

        {/* Kabuto Dome Helmet */}
        <path
          d="M40 27 C40 16, 61 16, 63 29 L62 34 C54 36, 44 35, 39 31 Z"
          fill="url(#knSamuraiSteel)"
          stroke="url(#knSamuraiRim)"
          strokeWidth="0.85"
        />
        <path
          d="M46 18 C47 24, 47 30, 46 34"
          stroke="#6b7280"
          strokeWidth="0.5"
          strokeOpacity="0.55"
        />
        <path
          d="M53 17 C54 23, 54 29, 53 34"
          stroke="#9ca3af"
          strokeWidth="0.55"
          strokeOpacity="0.55"
        />

        {/* Horned Crescent Maedate Crest (Kuwagata) */}
        <path
          d="M56 22 C63 14, 71 10, 75 7 C70 15, 65 21, 59 25 Z"
          fill="url(#knAgedGold)"
          stroke="#5c4728"
          strokeWidth="0.4"
        />
        <path
          d="M53 21 C54 14, 52 10, 49 7 C55 11, 57 16, 56 22 Z"
          fill="url(#knAgedGold)"
          opacity="0.9"
        />

        {/* Menpo Face Mask */}
        <path
          d="M50 32 L61 32 L60 39 L53 41 L49 36 Z"
          fill="#14161a"
          stroke="#6b7280"
          strokeWidth="0.55"
        />
        <path
          d="M52 34.5 L60 34.8"
          stroke="#c85a32"
          strokeWidth="0.65"
          strokeOpacity="0.75"
        />

        {/* Do (Lamellar Chest Armor) */}
        <path
          d="M36 45 L58 45 L61 68 L39 68 Z"
          fill="url(#knSamuraiSteel)"
          stroke="url(#knSamuraiRim)"
          strokeWidth="0.8"
        />
        <line
          x1="38"
          y1="51"
          x2="59"
          y2="51"
          stroke="#c85a32"
          strokeWidth="0.7"
          strokeOpacity="0.65"
        />
        <line
          x1="38.5"
          y1="57"
          x2="60"
          y2="57"
          stroke="#c85a32"
          strokeWidth="0.7"
          strokeOpacity="0.65"
        />
        <line
          x1="39"
          y1="63"
          x2="60.5"
          y2="63"
          stroke="#9ca3af"
          strokeWidth="0.6"
          strokeOpacity="0.5"
        />

        {/* Obi Waist Sash & Kusazuri Tassets */}
        <rect x="38" y="67" width="24" height="4.2" rx="0.8" fill="#8f3f24" />
        <path
          d="M38 71.5 L48 71.5 L46 84 L35 83 Z"
          fill="#1e2228"
          stroke="url(#knSamuraiRim)"
          strokeWidth="0.6"
        />
        <path
          d="M50 71.5 L61 71.5 L63 83 L52 84 Z"
          fill="#16191e"
          stroke="url(#knSamuraiRim)"
          strokeWidth="0.6"
        />
        <line
          x1="37"
          y1="77.5"
          x2="47"
          y2="77.5"
          stroke="#c85a32"
          strokeWidth="0.6"
          strokeOpacity="0.7"
        />
        <line
          x1="51"
          y1="77.5"
          x2="62"
          y2="77.5"
          stroke="#c85a32"
          strokeWidth="0.6"
          strokeOpacity="0.7"
        />

        {/* Sode (Layered Rectangular Shoulder Armor) */}
        <path
          d="M31 44 L47 43 L48 56 L30 57 Z"
          fill="url(#knSamuraiSteel)"
          stroke="url(#knSamuraiRim)"
          strokeWidth="0.75"
        />
        <line
          x1="31"
          y1="48.5"
          x2="47.5"
          y2="48"
          stroke="#c85a32"
          strokeWidth="0.65"
          strokeOpacity="0.7"
        />
        <line
          x1="30.5"
          y1="53"
          x2="47.5"
          y2="52.5"
          stroke="#9ca3af"
          strokeWidth="0.55"
          strokeOpacity="0.5"
        />

        {/* Hakama & Suneate */}
        <path d="M37 83 L26 105 L35 106 L45 84 Z" fill="#181b20" />
        <path d="M51 83 L66 103 L57 105 L47 84 Z" fill="#111317" />

        {/* Articulated Sword Arm & Traditional Curved Katana */}
        <g className="knight-sword-arm">
          <rect
            x="44"
            y="45"
            width="16"
            height="5.2"
            rx="2.4"
            fill="url(#knSamuraiSteel)"
            stroke="url(#knSamuraiRim)"
            strokeWidth="0.65"
          />
          <rect
            x="52"
            y="45.8"
            width="13"
            height="3.6"
            rx="0.8"
            fill="#1f1a19"
            stroke="#525862"
            strokeWidth="0.4"
          />
          <path
            d="M54 45.8 L56 49.4 M57 45.8 L59 49.4 M60 45.8 L62 49.4"
            stroke="#c85a32"
            strokeWidth="0.55"
            strokeOpacity="0.8"
          />
          <ellipse
            cx="66"
            cy="47.6"
            rx="1.7"
            ry="5.6"
            fill="url(#knAgedGold)"
            stroke="#5c4728"
            strokeWidth="0.45"
          />
          <path
            className="katana-blade katana-blade-body"
            d="M67.2 46.2 Q 92 43.2, 114 36.2 Q 112.5 39.2, 108 40.4 Q 88 45.8, 67.2 48.8 Z"
            fill="url(#knKatanaBlade)"
            stroke="#09090b"
            strokeWidth="0.45"
          />
          <path
            className="katana-blade katana-blade-edge"
            d="M69 47.4 Q 90 44.6, 111 38.4"
            fill="none"
            stroke="#475569"
            strokeWidth="0.7"
            strokeOpacity="0.9"
          />
          <g className="blade-glint-star">
            <path
              className="blade-glint-path"
              d="M92 27 L93.2 34.2 L100.5 35.5 L93.2 36.8 L92 44 L90.8 36.8 L83.5 35.5 L90.8 34.2 Z"
              fill="#38bdf8"
            />
          </g>
        </g>
      </svg>

      {/* Diagonal Wordmark Cut Layers */}
      <span className="logo-stage">
        <span className="logo-spacer" aria-hidden="true">
          KNIGHTOS
        </span>
        <span className="logo-half logo-half-top" aria-hidden="true">
          KNIGHTOS
        </span>
        <span className="logo-half logo-half-bottom" aria-hidden="true">
          KNIGHTOS
        </span>
        <span className="logo-sheen" aria-hidden="true" />
      </span>

      {/* Fine Razor-Thin Light Streak */}
      <span className="slash-layer" aria-hidden="true">
        <span className="slash-streak" />
        <span className="slash-streak slash-streak-hairline" />
      </span>

      {/* Permanently Mounted Metallic Glint Particles (pure CSS trigger) */}
      <span className="spark-container" aria-hidden="true">
        {GLINT_MOTES.map((mote, i) => (
          <span
            key={i}
            className="glint-mote"
            style={
              {
                left: mote.left,
                top: mote.top,
                width: mote.size,
                height: mote.size,
                "--tx": mote.tx,
                "--ty": mote.ty,
                "--d": mote.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </span>
    </span>
  );
}
