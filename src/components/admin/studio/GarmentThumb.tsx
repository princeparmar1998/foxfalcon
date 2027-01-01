"use client";

import React from "react";
import type { StudioGarmentDTO } from "@/lib/studio/types";
import { cn } from "@/lib/utils";

/**
 * Renders a studio-shaded garment preview thumbnail matching each silhouette
 * (Regular Tee, Oversized Tee, Boxy Tee, Women's Tee, Long-Sleeve Henley, Pullover Hoodie, Oversized Hoodie, Cropped Hoodie)
 * or displays an uploaded thumbnailUrl when available.
 */
export function GarmentThumb({
  garment,
  size = "md",
  className,
}: {
  garment?: StudioGarmentDTO | null;
  size?: "sm" | "md";
  className?: string;
}) {
  const slug = (garment?.slug || "").toLowerCase();
  const cat = (garment?.category || "").toLowerCase();
  const name = (garment?.name || "").toLowerCase();
  const gender = (garment?.gender || "").toUpperCase();

  if (garment?.thumbnailUrl) {
    return (
      <div
        className={cn(
          "relative overflow-hidden bg-gradient-to-b from-[#E5E6EA] to-[#C8CBD2] dark:from-zinc-800 dark:to-zinc-900 flex items-center justify-center",
          size === "sm" ? "w-5 h-5 rounded-md" : "w-full h-full rounded-xl",
          className
        )}
      >
        <img
          src={garment.thumbnailUrl}
          alt={garment.name}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const isHoodie = cat.includes("hoodie") || slug.includes("hoodie") || name.includes("hoodie");
  const isHenley = cat.includes("henley") || slug.includes("henley") || name.includes("henley");
  const isOversized = slug.includes("oversized") || name.includes("oversized");
  const isBoxy = slug.includes("boxy") || name.includes("boxy");
  const isCropped = slug.includes("cropped") || name.includes("cropped");
  const isWomen = gender === "WOMEN" || slug.includes("women");

  const gradId = `gThumb_${garment?.id || "default"}_${size}`;

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-gradient-to-b from-[#E4E5E9] to-[#C7C9D0] dark:from-zinc-800 dark:to-zinc-900 flex items-center justify-center select-none",
        size === "sm" ? "w-5 h-5 rounded-md" : "w-full h-full rounded-xl",
        className
      )}
    >
      <svg
        viewBox="0 0 120 120"
        className={cn("w-full h-full", size === "sm" ? "p-0.5" : "p-2")}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#F1F2F4" />
            <stop offset="100%" stopColor="#D6D8DF" />
          </linearGradient>
          <filter id={`${gradId}_sh`} x="-15%" y="-15%" width="130%" height="140%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#18181B" floodOpacity="0.22" />
          </filter>
        </defs>

        {isHoodie ? (
          <g filter={`url(#${gradId}_sh)`}>
            {/* Hood */}
            <path
              d="M44 26 C44 13, 76 13, 76 26 L73 34 L47 34 Z"
              fill={`url(#${gradId})`}
              stroke="#B4B7C0"
              strokeWidth="0.9"
            />
            <ellipse cx="60" cy="27" rx="10" ry="7" fill="#3F3F46" opacity="0.28" />
            {/* Body + Sleeves */}
            <path
              d={
                isCropped
                  ? "M46 31 L27 38 L18 76 L26 78 L34 50 L36 86 L84 86 L86 50 L94 78 L102 76 L93 38 L74 31 Z"
                  : isOversized
                    ? "M44 30 L21 38 L14 82 L24 84 L32 52 L32 98 L88 98 L88 52 L96 84 L106 82 L99 38 L76 30 Z"
                    : "M45 30 L25 38 L17 82 L26 84 L34 52 L35 97 L85 97 L86 52 L94 84 L103 82 L95 38 L75 30 Z"
              }
              fill={`url(#${gradId})`}
              stroke="#B8BBC4"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            {/* Kangaroo pocket */}
            <path
              d={
                isCropped
                  ? "M44 68 L76 68 L79 81 L41 81 Z"
                  : "M43 71 L77 71 L81 89 L39 89 Z"
              }
              fill="none"
              stroke="#C2C5CE"
              strokeWidth="1"
            />
            {/* Ribbed waistband */}
            <rect
              x={isOversized ? 32 : 35}
              y={isCropped ? 82 : 92}
              width={isOversized ? 56 : 50}
              height="5"
              rx="1"
              fill="#E2E4E9"
              stroke="#C2C5CE"
              strokeWidth="0.6"
            />
            {/* Soft fold lines */}
            <path d="M51 44 Q53 58 49 69" fill="none" stroke="#D1D4DC" strokeWidth="0.9" />
            <path d="M69 44 Q67 58 71 69" fill="none" stroke="#D1D4DC" strokeWidth="0.9" />
          </g>
        ) : isHenley ? (
          <g filter={`url(#${gradId}_sh)`}>
            {/* Long-sleeve Henley body */}
            <path
              d="M46 24 C51 31, 69 31, 74 24 L94 33 L103 84 L93 86 L85 51 L84 99 L36 99 L35 51 L27 86 L17 84 L26 33 Z"
              fill={`url(#${gradId})`}
              stroke="#B8BBC4"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            {/* Crew inner neck shadow */}
            <path d="M47 24 C52 30, 68 30, 73 24 C67 21, 53 21, 47 24 Z" fill="#52525B" opacity="0.24" />
            {/* 3-Button Henley Placket */}
            <rect x="57.2" y="29" width="5.6" height="19" rx="1" fill="#EAECEF" stroke="#C5C8D1" strokeWidth="0.8" />
            <circle cx="60" cy="33" r="1.2" fill="#9CA3AF" />
            <circle cx="60" cy="38.5" r="1.2" fill="#9CA3AF" />
            <circle cx="60" cy="44" r="1.2" fill="#9CA3AF" />
            {/* Subtle fold */}
            <path d="M49 52 Q52 72 47 91" fill="none" stroke="#D4D7DF" strokeWidth="0.9" />
          </g>
        ) : (
          <g filter={`url(#${gradId}_sh)`}>
            {/* T-Shirt Silhouettes (Regular / Oversized Drop-Shoulder / Boxy / Women's Relaxed) */}
            <path
              d={
                isOversized
                  ? "M45 23 C51 30, 69 30, 75 23 L97 30 L108 61 L88 67 L85 53 L86 101 L34 101 L35 53 L32 67 L12 61 L23 30 Z"
                  : isBoxy
                    ? "M45 24 C51 30, 69 30, 75 24 L96 31 L106 58 L87 63 L85 51 L86 92 L34 92 L35 51 L33 63 L14 58 L24 31 Z"
                    : isWomen
                      ? "M47 23 C52 33, 68 33, 73 23 L92 31 L99 52 L84 57 L81 48 L82 97 Q60 100 38 97 L39 48 L36 57 L21 52 L28 31 Z"
                      : "M46 23 C51 30, 69 30, 74 23 L94 31 L103 56 L86 61 L84 49 L83 99 L37 99 L36 49 L34 61 L17 56 L26 31 Z"
              }
              fill={`url(#${gradId})`}
              stroke="#B8BBC4"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            {/* Collar rib + back neck interior */}
            <path
              d={
                isWomen
                  ? "M47 23 C52 32, 68 32, 73 23 C67 20, 53 20, 47 23 Z"
                  : "M46 23 C51 29, 69 29, 74 23 C68 20, 52 20, 46 23 Z"
              }
              fill="#52525B"
              opacity="0.22"
            />
            <path
              d={
                isWomen
                  ? "M46 23 C51 34, 69 34, 74 23"
                  : "M45 23 C51 31, 69 31, 75 23"
              }
              fill="none"
              stroke="#C5C8D1"
              strokeWidth="1.4"
            />
            {/* Soft garment drape crease lines */}
            <path d="M47 49 Q51 70 46 92" fill="none" stroke="#D4D7DF" strokeWidth="0.9" />
            <path d="M72 54 Q69 72 73 91" fill="none" stroke="#D4D7DF" strokeWidth="0.9" />
          </g>
        )}
      </svg>
    </div>
  );
}
