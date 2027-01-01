"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePrefetchCatalog, usePrefetchProduct } from "@/hooks/use-queries";
import { cn } from "@/lib/utils";

export interface ShowrailProduct {
  id: string;
  name: string;
  price: number;
  images?: string[] | null;
  category?: { name: string } | null;
}

interface ShowrailItem {
  id: string;
  name: string;
  price: number;
  href: string;
  image?: string;
  palette: {
    base: string;
    dark: string;
    light: string;
    hoodInner: string;
    rib: string;
    cord: string;
    accent: string;
    accent2: string;
  };
  graphic: "crest" | "pine" | "sun" | "midnight" | "sunset";
  isFallback: boolean;
}

const FALLBACK_ITEMS: ShowrailItem[] = [
  {
    id: "knightos-crimson-hoodie",
    name: "Crimson Knight Hoodie",
    price: 2499,
    href: "/shop",
    palette: {
      base: "#6E1326",
      dark: "#3E0814",
      light: "#8F223A",
      hoodInner: "#27040C",
      rib: "#530D1C",
      cord: "#D6C6CA",
      accent: "#F3ECEE",
      accent2: "#D89FA9",
    },
    graphic: "crest",
    isFallback: true,
  },
  {
    id: "knightos-forest-hoodie",
    name: "Alpine Moss Hoodie",
    price: 2599,
    href: "/shop",
    palette: {
      base: "#1E4229",
      dark: "#102416",
      light: "#2F5C3D",
      hoodInner: "#09160D",
      rib: "#152F1D",
      cord: "#C7CFC8",
      accent: "#ECEAE3",
      accent2: "#9DB59F",
    },
    graphic: "pine",
    isFallback: true,
  },
  {
    id: "knightos-sand-hoodie",
    name: "Warm Sand Heavy Hoodie",
    price: 2699,
    href: "/shop",
    palette: {
      base: "#D8CBB8",
      dark: "#AD9F8B",
      light: "#E9DFD0",
      hoodInner: "#8B7D6A",
      rib: "#C3B49E",
      cord: "#F5F0E8",
      accent: "#1C1A19",
      accent2: "#D94C2B",
    },
    graphic: "sun",
    isFallback: true,
  },
  {
    id: "knightos-midnight-peak",
    name: "Midnight Peak Hoodie",
    price: 2899,
    href: "/shop",
    palette: {
      base: "#151619",
      dark: "#09090B",
      light: "#2A2C32",
      hoodInner: "#050506",
      rib: "#0F1013",
      cord: "#4A4C52",
      accent: "#E7DFD2",
      accent2: "#9A9FA8",
    },
    graphic: "midnight",
    isFallback: true,
  },
  {
    id: "knightos-sunset-peak",
    name: "Sunset Peak Hoodie",
    price: 2899,
    href: "/shop",
    palette: {
      base: "#141518",
      dark: "#08080A",
      light: "#282A30",
      hoodInner: "#040405",
      rib: "#0E0F12",
      cord: "#45474D",
      accent: "#F4F1EC",
      accent2: "#E85A1F",
    },
    graphic: "sunset",
    isFallback: true,
  },
];

// Quadratic Bezier rail geometry inside viewBox 0 0 1200 100
const RAIL_P0 = { x: 56, y: 24 };
const RAIL_P1 = { x: 600, y: 102 };
const RAIL_P2 = { x: 1144, y: 24 };

function railPoint(t: number) {
  const mt = 1 - t;
  return {
    x: mt * mt * RAIL_P0.x + 2 * mt * t * RAIL_P1.x + t * t * RAIL_P2.x,
    y: mt * mt * RAIL_P0.y + 2 * mt * t * RAIL_P1.y + t * t * RAIL_P2.y,
  };
}

const SLOT_TS = [0.145, 0.32, 0.5, 0.68, 0.855];

function GraphicArt({
  variant,
  accent,
  accent2,
  side = false,
}: {
  variant: ShowrailItem["graphic"];
  accent: string;
  accent2: string;
  side?: boolean;
}) {
  if (variant === "crest") {
    return (
      <g opacity={side ? 0.9 : 0.96}>
        <text
          x="0"
          y="-10"
          textAnchor="middle"
          fill={accent}
          fontSize="13"
          fontWeight="900"
          letterSpacing="2.2"
          fontFamily="sans-serif"
        >
          KNIGHTOS
        </text>
        <path
          d="M-24 2 L0 -28 L24 2 L14 2 L0 -14 L-14 2 Z"
          fill={accent2}
          opacity="0.9"
        />
        <rect x="-18" y="8" width="36" height="3" rx="1.5" fill={accent} />
        <text
          x="0"
          y="22"
          textAnchor="middle"
          fill={accent}
          fontSize="6.5"
          fontWeight="700"
          letterSpacing="2"
          fontFamily="sans-serif"
        >
          EST. 2025
        </text>
      </g>
    );
  }

  if (variant === "pine") {
    return (
      <g opacity={side ? 0.9 : 0.96}>
        <circle cx="0" cy="-6" r="24" fill={accent} opacity="0.92" />
        <path
          d="M-22 10 L-8 -16 L2 2 L10 -12 L24 10 Z"
          fill="#152F1D"
        />
        <path
          d="M-22 10 L-8 -16 L-3 -6 L-12 -1 L-15 10 Z"
          fill={accent2}
          opacity="0.5"
        />
        <rect x="-24" y="10" width="48" height="3" rx="1.5" fill="#152F1D" />
      </g>
    );
  }

  if (variant === "sun") {
    return (
      <g opacity={side ? 0.92 : 0.98}>
        <circle cx="0" cy="-8" r="19" fill={accent2} />
        <path
          d="M-28 12 L-10 -8 L2 4 L12 -11 L28 12 Z"
          fill={accent}
        />
        <path
          d="M-10 -8 L-5 2 L2 4 L-6 -4 Z"
          fill="#EFE7DA"
          opacity="0.65"
        />
        <path d="M-22 16 Q0 22 22 16" stroke={accent} strokeWidth="2.5" fill="none" />
      </g>
    );
  }

  if (variant === "midnight") {
    return (
      <g opacity={side ? 0.92 : 0.98}>
        <circle cx="0" cy="-8" r="26" fill={accent} />
        <path
          d="M-28 14 L-12 -10 L-2 2 L8 -20 L20 2 L28 14 Z"
          fill="#151619"
        />
        <path
          d="M8 -20 L13 -6 L4 -3 Z"
          fill={accent}
          opacity="0.85"
        />
        <path
          d="M-12 -10 L-7 -1 L-15 2 Z"
          fill={accent2}
          opacity="0.7"
        />
        <path
          d="M-30 14 L-24 6 L-18 14 L-11 4 L-4 14 L3 5 L10 14 L17 4 L24 14 L30 7 L33 14 Z"
          fill="#0C0D10"
        />
      </g>
    );
  }

  // sunset
  return (
    <g opacity={side ? 0.92 : 0.98}>
      <circle cx="0" cy="-12" r="17" fill={accent2} />
      <path
        d="M-30 12 L-14 -7 L-3 3 L9 -18 L21 4 L30 12 Z"
        fill={accent}
      />
      <path
        d="M-14 -7 L-3 3 L-11 10 L-20 12 Z"
        fill="#141518"
      />
      <path
        d="M9 -18 L21 4 L11 8 L4 -4 Z"
        fill="#141518"
      />
      <path
        d="M-30 12 Q0 20 30 12"
        stroke={accent}
        strokeWidth="2.5"
        fill="none"
        opacity="0.85"
      />
    </g>
  );
}

function HoodieFrontSVG({ item }: { item: ShowrailItem }) {
  const { palette, graphic, id } = item;
  const gId = `f-${id}`;
  return (
    <svg
      viewBox="0 0 220 260"
      className="w-full h-full drop-shadow-[0_24px_30px_rgba(0,0,0,0.22)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${gId}-body`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={palette.dark} />
          <stop offset="28%" stopColor={palette.base} />
          <stop offset="54%" stopColor={palette.light} />
          <stop offset="82%" stopColor={palette.base} />
          <stop offset="100%" stopColor={palette.dark} />
        </linearGradient>
        <linearGradient id={`${gId}-sleeveL`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.light} />
          <stop offset="55%" stopColor={palette.base} />
          <stop offset="100%" stopColor={palette.dark} />
        </linearGradient>
        <linearGradient id={`${gId}-sleeveR`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.base} />
          <stop offset="60%" stopColor={palette.dark} />
          <stop offset="100%" stopColor={palette.hoodInner} />
        </linearGradient>
        <radialGradient id={`${gId}-hood`} cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor={palette.light} />
          <stop offset="65%" stopColor={palette.base} />
          <stop offset="100%" stopColor={palette.dark} />
        </radialGradient>
      </defs>

      {/* Back hood collar */}
      <path
        d="M72 48 C70 20 86 12 110 12 C134 12 150 20 148 48 Z"
        fill={palette.hoodInner}
      />
      {/* Left sleeve */}
      <path
        d="M54 58 C34 68 22 98 18 148 L15 206 C15 210 19 213 24 213 L45 213 C49 213 52 210 52 206 L58 140 L63 108 Z"
        fill={`url(#${gId}-sleeveL)`}
      />
      {/* Right sleeve */}
      <path
        d="M166 58 C186 68 198 98 202 148 L205 206 C205 210 201 213 196 213 L175 213 C171 213 168 210 168 206 L162 140 L157 108 Z"
        fill={`url(#${gId}-sleeveR)`}
      />
      {/* Left ribbed cuff */}
      <path
        d="M16 204 L49 204 L47 224 C47 227 44 229 41 229 L23 229 C20 229 18 227 18 224 Z"
        fill={palette.rib}
      />
      {/* Right ribbed cuff */}
      <path
        d="M171 204 L204 204 L202 224 C202 227 200 229 197 229 L179 229 C176 229 173 227 173 224 Z"
        fill={palette.rib}
      />
      {/* Main Torso */}
      <path
        d="M54 58 C66 48 86 44 110 44 C134 44 154 48 166 58 L163 206 L57 206 Z"
        fill={`url(#${gId}-body)`}
      />
      {/* Ribbed Hem */}
      <path
        d="M57 206 L163 206 L160 228 C160 232 156 234 152 234 L68 234 C64 234 60 232 60 228 Z"
        fill={palette.rib}
      />
      {/* Subtle rib lines */}
      <g stroke={palette.dark} strokeWidth="0.8" opacity="0.35">
        <line x1="72" y1="208" x2="72" y2="232" />
        <line x1="88" y1="208" x2="88" y2="232" />
        <line x1="110" y1="208" x2="110" y2="232" />
        <line x1="132" y1="208" x2="132" y2="232" />
        <line x1="148" y1="208" x2="148" y2="232" />
      </g>
      {/* Kangaroo Pocket */}
      <path
        d="M74 166 L146 166 L154 204 L66 204 Z"
        fill={palette.dark}
        opacity="0.22"
      />
      <path
        d="M74 166 L146 166 M74 166 L66 196 M146 166 L154 196"
        stroke={palette.dark}
        strokeWidth="1.5"
        opacity="0.45"
        fill="none"
      />
      {/* Sleeve fold highlights */}
      <path
        d="M36 96 C32 130 34 162 29 194"
        stroke={palette.light}
        strokeWidth="2.5"
        opacity="0.18"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M184 96 C188 130 186 162 191 194"
        stroke={palette.light}
        strokeWidth="2"
        opacity="0.12"
        fill="none"
        strokeLinecap="round"
      />
      {/* Outer Hood Wrap */}
      <path
        d="M70 50 C68 20 84 14 110 14 C136 14 152 20 150 50 C140 60 124 66 110 66 C96 66 80 60 70 50 Z"
        fill={`url(#${gId}-hood)`}
      />
      {/* Inner dark opening */}
      <ellipse cx="110" cy="40" rx="26" ry="18" fill={palette.hoodInner} />
      <path
        d="M84 42 C92 54 128 54 136 42 C132 58 88 58 84 42 Z"
        fill={palette.base}
        opacity="0.8"
      />
      {/* Drawstrings */}
      <path
        d="M98 56 C96 70 98 84 96 96"
        stroke={palette.cord}
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M122 56 C124 70 122 84 124 96"
        stroke={palette.cord}
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      {/* Metal aglets */}
      <rect x="94.8" y="94" width="2.4" height="5" rx="1" fill="#A7AAB2" />
      <rect x="122.8" y="94" width="2.4" height="5" rx="1" fill="#A7AAB2" />
      {/* Chest Graphic Print */}
      <g transform="translate(110, 126) scale(1.08)">
        <GraphicArt
          variant={graphic}
          accent={palette.accent}
          accent2={palette.accent2}
        />
      </g>
    </svg>
  );
}

function HoodieSideSVG({ item }: { item: ShowrailItem }) {
  const { palette, graphic, id } = item;
  const gId = `s-${id}`;
  return (
    <svg
      viewBox="0 0 120 260"
      className="w-full h-full drop-shadow-[0_22px_26px_rgba(0,0,0,0.20)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${gId}-body`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={palette.dark} />
          <stop offset="35%" stopColor={palette.base} />
          <stop offset="72%" stopColor={palette.light} />
          <stop offset="100%" stopColor={palette.dark} />
        </linearGradient>
        <linearGradient id={`${gId}-hood`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.light} />
          <stop offset="55%" stopColor={palette.base} />
          <stop offset="100%" stopColor={palette.dark} />
        </linearGradient>
      </defs>

      {/* Back profile hood drape */}
      <path
        d="M52 24 C68 6 98 8 104 28 C108 42 100 58 88 64 L52 54 Z"
        fill={`url(#${gId}-hood)`}
      />
      <path
        d="M58 28 C72 15 90 16 95 30 C92 42 84 52 72 56 Z"
        fill={palette.hoodInner}
        opacity="0.55"
      />

      {/* Torso profile */}
      <path
        d="M36 52 C48 42 74 44 86 58 C92 98 88 158 82 210 L40 212 C32 162 28 102 36 52 Z"
        fill={`url(#${gId}-body)`}
      />

      {/* Peek of front graphic along left edge */}
      <g
        transform="translate(34, 120) scale(0.42, 0.92)"
        style={{ clipPath: "inset(0 0 0 38%)" }}
      >
        <GraphicArt
          variant={graphic}
          accent={palette.accent}
          accent2={palette.accent2}
          side
        />
      </g>

      {/* Hanging profile sleeve */}
      <path
        d="M54 68 C74 72 86 106 82 158 L77 212 C77 216 74 218 69 218 L51 218 C47 218 44 216 44 211 L42 146 C42 106 44 74 54 68 Z"
        fill={palette.dark}
        opacity="0.55"
      />
      <path
        d="M57 70 C74 76 82 110 78 158 L73 206 C73 209 70 212 66 212 L52 212 C48 212 46 209 46 205 L46 146 C46 108 48 76 57 70 Z"
        fill={`url(#${gId}-body)`}
      />

      {/* Soft fabric crease lines on sleeve */}
      <path
        d="M55 96 C62 126 56 158 58 192"
        stroke={palette.light}
        strokeWidth="2"
        opacity="0.2"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M66 104 C70 132 68 164 64 196"
        stroke={palette.dark}
        strokeWidth="2"
        opacity="0.35"
        fill="none"
        strokeLinecap="round"
      />

      {/* Ribbed sleeve cuff */}
      <path
        d="M46 208 L76 208 L74 228 C74 231 71 233 67 233 L52 233 C48 233 46 231 46 228 Z"
        fill={palette.rib}
      />

      {/* Ribbed back waist hem */}
      <path
        d="M36 206 L48 206 L48 224 C48 226 45 228 42 228 L39 228 C37 228 36 226 36 223 Z"
        fill={palette.rib}
        opacity="0.9"
      />

      {/* Drawstring */}
      <path
        d="M42 52 C40 68 41 82 40 94"
        stroke={palette.cord}
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

function ProductGarmentCard({
  item,
  isActive,
}: {
  item: ShowrailItem;
  isActive: boolean;
}) {
  return (
    <div
      className={cn(
        "relative w-full h-full rounded-[18px] overflow-hidden border shadow-[0_24px_34px_rgba(0,0,0,0.22)] transition-all duration-500",
        isActive
          ? "border-black/15 dark:border-white/25"
          : "border-black/10 dark:border-white/10"
      )}
      style={{
        backgroundColor: item.palette.base,
      }}
    >
      {item.image ? (
        <img
          src={item.image}
          alt={item.name}
          className="w-full h-full object-cover object-center"
          draggable={false}
        />
      ) : (
        <HoodieFrontSVG item={item} />
      )}
      {/* Subtle studio sheen */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/15 via-transparent to-white/15" />
    </div>
  );
}

export function ShowrailRack({
  products = [],
}: {
  products?: ShowrailProduct[];
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const prefetchProduct = usePrefetchProduct();
  const prefetchCatalog = usePrefetchCatalog();

  const items: ShowrailItem[] = useMemo(() => {
    const mappedDb: ShowrailItem[] = (products || []).slice(0, 5).map((p, idx) => {
      const fallback = FALLBACK_ITEMS[idx % FALLBACK_ITEMS.length];
      return {
        id: p.id,
        name: p.name,
        price: p.price,
        href: `/shop/${p.id}`,
        image: p.images?.[0] || undefined,
        palette: fallback.palette,
        graphic: fallback.graphic,
        isFallback: false,
      };
    });

    // Always fill the rail up to 5 garments so it never looks sparse when DB has 0-4 products
    if (mappedDb.length < 5) {
      const needed = 5 - mappedDb.length;
      const fillers = FALLBACK_ITEMS.slice(mappedDb.length, mappedDb.length + needed);
      return [...mappedDb, ...fillers];
    }

    return mappedDb;
  }, [products]);

  const activeItem = activeIndex !== null ? items[activeIndex] : null;

  return (
    <section
      aria-label="Showrail Rack - Interactive Rail"
      className={cn(
        "relative w-full overflow-hidden py-10 sm:py-16 md:py-24 transition-colors duration-500",
        "bg-[#F3F0EA] text-[#111111]",
        "dark:bg-[#141417] dark:text-[#F4F3EF]"
      )}
      style={{
        backgroundImage:
          "radial-gradient(ellipse 75% 60% at 50% 42%, rgba(255,255,255,0.52) 0%, rgba(243,240,234,0) 70%)",
      }}
    >
      {/* Subtle dark mode radial lift */}
      <div className="pointer-events-none absolute inset-0 hidden dark:block bg-[radial-gradient(ellipse_70%_55%_at_50%_40%,rgba(255,255,255,0.06)_0%,rgba(20,20,23,0)_72%)]" />

      {/* Top Eyebrow */}
      <div className="relative z-10 text-center mb-4 sm:mb-6 md:mb-8 px-4">
        <span className="text-[9.5px] sm:text-[10px] md:text-[11px] font-semibold uppercase tracking-[0.24em] sm:tracking-[0.28em] text-[#6B665E] dark:text-zinc-400">
          Interactive Rail · Hover to Turn
        </span>
      </div>

      {/* Rail & Garments Stage */}
      <div
        className="relative mx-auto w-full max-w-[1220px] px-1 sm:px-6"
        onMouseLeave={() => setActiveIndex(null)}
      >
        {/* Inner stage preserves exact ratio between SVG rail & hanging hook points */}
        <div
          className="relative w-full h-[225px] sm:h-[345px] md:h-[440px] [--rail-h:48px] sm:[--rail-h:76px] md:[--rail-h:92px]"
        >
          {/* Curved Metallic Chrome Rail */}
          <svg
            viewBox="0 0 1200 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 top-0 w-full z-10"
            style={{ height: "var(--rail-h)" }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="railChrome" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#E6EAEE" />
                <stop offset="28%" stopColor="#FFFFFF" />
                <stop offset="56%" stopColor="#9DA4AD" />
                <stop offset="85%" stopColor="#6D747E" />
                <stop offset="100%" stopColor="#B8BEC7" />
              </linearGradient>
              <radialGradient id="railKnob" cx="38%" cy="32%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="45%" stopColor="#C7CCD3" />
                <stop offset="82%" stopColor="#7A818B" />
                <stop offset="100%" stopColor="#585E67" />
              </radialGradient>
              <filter id="railShadow" x="-10%" y="-40%" width="120%" height="260%">
                <feDropShadow
                  dx="0"
                  dy="8"
                  stdDeviation="6"
                  floodColor="#000000"
                  floodOpacity="0.16"
                />
              </filter>
            </defs>

            {/* Curved bar */}
            <path
              d={`M ${RAIL_P0.x} ${RAIL_P0.y} Q ${RAIL_P1.x} ${RAIL_P1.y} ${RAIL_P2.x} ${RAIL_P2.y}`}
              stroke="url(#railChrome)"
              strokeWidth="8.5"
              strokeLinecap="round"
              fill="none"
              filter="url(#railShadow)"
            />
            {/* Top specular glint */}
            <path
              d={`M ${RAIL_P0.x + 8} ${RAIL_P0.y - 2} Q ${RAIL_P1.x} ${RAIL_P1.y - 2.5} ${RAIL_P2.x - 8} ${RAIL_P2.y - 2}`}
              stroke="#FFFFFF"
              strokeWidth="1.5"
              strokeOpacity="0.82"
              fill="none"
            />
            {/* Left spherical end-cap */}
            <circle
              cx={RAIL_P0.x - 5}
              cy={RAIL_P0.y}
              r="9.5"
              fill="url(#railKnob)"
              filter="url(#railShadow)"
            />
            {/* Right spherical end-cap */}
            <circle
              cx={RAIL_P2.x + 5}
              cy={RAIL_P2.y}
              r="9.5"
              fill="url(#railKnob)"
              filter="url(#railShadow)"
            />
          </svg>

          {/* 5 Hanging Garments */}
          {items.map((item, idx) => {
            const t = SLOT_TS[idx] ?? 0.5;
            const pt = railPoint(t);
            const leftPct = (pt.x / 1200) * 100;
            // Convert rail curve y (0..100) into stage top offset matching rail SVG height
            const isActive = activeIndex === idx;
            const isNeighborLeft = activeIndex !== null && idx < activeIndex;
            const isNeighborRight = activeIndex !== null && idx > activeIndex;

            // Gentle outward shift when another garment opens up (percentage keeps mobile safe)
            const pushPct = isNeighborLeft ? -4 : isNeighborRight ? 4 : 0;

            return (
              <div
                key={item.id}
                className={cn(
                  "absolute top-0 flex flex-col items-center",
                  isActive ? "z-30" : "z-20"
                )}
                style={{
                  left: `${leftPct + pushPct}%`,
                  transform: "translate(-50%, 0)",
                  transition: "left 520ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                onMouseEnter={() => {
                  setActiveIndex(idx);
                  prefetchProduct(item.id, item.href);
                }}
                onFocus={() => {
                  setActiveIndex(idx);
                  prefetchProduct(item.id, item.href);
                }}
              >
                {/* Vertical anchor offset aligned precisely to rail curve */}
                <div
                  className="pointer-events-none"
                  style={{
                    height: `calc(var(--rail-h) * ${(pt.y / 100).toFixed(4)})`,
                  }}
                />

                {/* Chrome Hanger Hook hugging the rail */}
                <svg
                  viewBox="0 0 40 34"
                  className={cn(
                    "w-5 h-5 sm:w-8 sm:h-7 md:w-9 md:h-8 -mt-[11px] sm:-mt-[13px] md:-mt-[14px]",
                    isActive ? "scale-105" : "scale-95 opacity-90"
                  )}
                  style={{ transition: "transform 500ms cubic-bezier(0.22, 1, 0.36, 1)" }}
                  aria-hidden="true"
                >
                  <path
                    d="M20 4 C20 1 25 1 25 6 C25 10 20 12 20 16 L20 26"
                    stroke="#8C939D"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M20 4 C20 1 25 1 25 6 C25 10 20 12 20 16 L20 26"
                    stroke="#F4F6F9"
                    strokeWidth="1"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M9 32 L20 24 L31 32"
                    stroke="#6F7680"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>

                {/* Interactive Garment Link */}
                <Link
                  href={item.href}
                  onClick={(e) => {
                    // On touch / narrow screens, first tap turns garment to face shopper
                    if (activeIndex !== idx && typeof window !== "undefined" && window.matchMedia("(hover: none)").matches) {
                      e.preventDefault();
                      setActiveIndex(idx);
                    }
                  }}
                  aria-label={`${item.name} — ₹${item.price.toLocaleString("en-IN")}`}
                  className="group relative block focus:outline-none"
                  style={{ perspective: "1200px" }}
                >
                  {/* 3D Turning Container */}
                  <div
                    className={cn(
                      "relative -mt-1.5 sm:-mt-2.5 flex items-start justify-center",
                      "w-[64px] h-[106px] sm:w-[138px] sm:h-[196px] md:w-[218px] md:h-[268px]"
                    )}
                    style={{
                      transformOrigin: "50% 0%",
                      transform: isActive
                        ? "rotateY(0deg) translateY(-4px) scale(1.18)"
                        : "rotateY(0deg) translateY(0px) scale(0.96)",
                      transformStyle: "preserve-3d",
                      transition: "transform 560ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  >
                    {item.isFallback || !item.image ? (
                      <>
                        {/* Side Profile Hoodie (default hanging state) */}
                        <div
                          className={cn(
                            "absolute inset-0 flex items-center justify-center",
                            isActive
                              ? "opacity-0 scale-x-75 pointer-events-none"
                              : "opacity-100 scale-x-100"
                          )}
                          style={{
                            transform: isActive ? "rotateY(68deg)" : "rotateY(0deg)",
                            transition: "all 520ms cubic-bezier(0.22, 1, 0.36, 1)",
                          }}
                        >
                          <div className="w-[62%] h-full">
                            <HoodieSideSVG item={item} />
                          </div>
                        </div>

                        {/* Front Facing Hoodie (hover/active state) */}
                        <div
                          className={cn(
                            "absolute inset-0 flex items-center justify-center",
                            isActive
                              ? "opacity-100 scale-x-100"
                              : "opacity-0 scale-x-50 pointer-events-none"
                          )}
                          style={{
                            transform: isActive ? "rotateY(0deg)" : "rotateY(-68deg)",
                            transition: "all 520ms cubic-bezier(0.22, 1, 0.36, 1)",
                          }}
                        >
                          <div className="w-[96%] h-full">
                            <HoodieFrontSVG item={item} />
                          </div>
                        </div>
                      </>
                    ) : (
                      /* Real DB Product Image inside 3D hanging frame */
                      <div
                        className="w-[82%] h-[92%] mt-2"
                        style={{
                          transform: isActive
                            ? "rotateY(0deg) scale(1.04)"
                            : "rotateY(-62deg) scale(0.94)",
                          transition: "transform 540ms cubic-bezier(0.22, 1, 0.36, 1)",
                        }}
                      >
                        <ProductGarmentCard item={item} isActive={isActive} />
                      </div>
                    )}
                  </div>
                </Link>
              </div>
            );
          })}

          {/* Floating Tooltip Card below Active Garment */}
          <div
            className={cn(
              "pointer-events-none absolute bottom-0 sm:bottom-2 z-40",
              activeItem ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
            )}
            style={{
              left:
                activeIndex !== null
                  ? `${Math.min(82, Math.max(18, (railPoint(SLOT_TS[activeIndex]).x / 1200) * 100))}%`
                  : "50%",
              transform: "translateX(-50%)",
              transition: "all 300ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {activeItem && (
              <div className="min-w-[132px] sm:min-w-[146px] rounded-xl bg-white dark:bg-[#222228] px-3 sm:px-4 py-1.5 sm:py-2 text-center shadow-[0_12px_30px_rgba(0,0,0,0.12)] border border-black/5 dark:border-white/10">
                <p className="text-[10.5px] sm:text-xs font-semibold text-[#18181B] dark:text-zinc-100 whitespace-nowrap leading-tight">
                  {activeItem.name}
                </p>
                <p className="text-[10.5px] sm:text-[11px] font-medium text-[#52525B] dark:text-zinc-400 mt-0.5 tabular-nums">
                  ₹{activeItem.price.toLocaleString("en-IN")}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Headline & CTA */}
      <div className="relative z-10 text-center mt-3 sm:mt-4 md:mt-6 px-4">
        <h2 className="text-[28px] sm:text-5xl md:text-[62px] font-black tracking-[-0.03em] leading-none uppercase text-[#111111] dark:text-white">
          Browse the Rail
        </h2>
        <div className="mt-4 sm:mt-5">
          <Link
            href="/shop"
            onMouseEnter={prefetchCatalog}
            onTouchStart={prefetchCatalog}
            className={cn(
              "inline-flex items-center justify-center rounded-full border px-6 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] transition-all duration-200",
              "border-[#1C1C1C] text-[#111111] hover:bg-[#111111] hover:text-white",
              "dark:border-white/70 dark:text-white dark:hover:bg-white dark:hover:text-[#141417]"
            )}
          >
            See Availability
          </Link>
        </div>
      </div>
    </section>
  );
}
