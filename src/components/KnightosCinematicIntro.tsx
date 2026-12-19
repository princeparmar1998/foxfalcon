"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { cn } from "@/lib/utils";

/**
 * Editorial Asset Configuration
 * Easily configurable list of male streetwear models and garments.
 * Documented so new campaign looks can be added or swapped without touching animation logic.
 */
export interface EditorialLook {
  id: string;
  src: string;
  alt: string;
  title: string;
  category: string;
  garment: string;
  gsm: string;
  lookNumber: string;
}

export const EDITORIAL_LOOKS: EditorialLook[] = [
  {
    id: "look-01",
    src: "/bluorng/drop_1.jpg",
    alt: "Knightos Washed Ash Crewneck & Relaxed Streetwear",
    title: "WASHED ASH CREWNECK",
    category: "PREMIUM COTTON",
    garment: "RELAXED FIT",
    gsm: "500 GSM",
    lookNumber: "01",
  },
  {
    id: "look-02",
    src: "/bluorng/drop_2.jpg",
    alt: "Knightos Street Archive Hoodie & Boxy Fit",
    title: "STREET ARCHIVE HOODIE",
    category: "PREMIUM HOODIE",
    garment: "COMFY FIT",
    gsm: "480 GSM",
    lookNumber: "02",
  },
  {
    id: "look-03",
    src: "/bluorng/drop_3.jpg",
    alt: "Knightos Magenta Heavy Knitwear",
    title: "TEXTURED CHUNKY KNIT",
    category: "WOOL BLEND",
    garment: "OVERSIZED FIT",
    gsm: "520 GSM",
    lookNumber: "03",
  },
  {
    id: "look-04",
    src: "/bluorng/drop_4.jpg",
    alt: "Knightos Crest Rugby Polo & Streetwear Tailoring",
    title: "CREST RUGBY POLO",
    category: "PREMIUM COTTON",
    garment: "EMBROIDERED",
    gsm: "380 GSM",
    lookNumber: "04",
  },
];

export function KnightosCinematicIntro() {
  const pathname = usePathname();
  const [isComplete, setIsComplete] = useState(false);
  const [mounted, setMounted] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  // Skip / Finish Handler with instant clean dismissal
  const handleComplete = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    // Clean up document body overflow
    if (typeof document !== "undefined") {
      document.body.style.overflow = "";
    }
    setIsComplete(true);
  }, []);

  const handleSkip = useCallback(() => {
    if (!containerRef.current) {
      handleComplete();
      return;
    }
    // Fast 0.25s fadeout on skip
    gsap.to(containerRef.current, {
      opacity: 0,
      duration: 0.25,
      ease: "power2.inOut",
      onComplete: handleComplete,
    });
  }, [handleComplete]);

  // Mount detection & reduced-motion check
  useEffect(() => {
    setMounted(true);

    // Keyboard ESC to skip
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleSkip();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    // Check user reduced motion preference
    if (typeof window !== "undefined") {
      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      if (mediaQuery.matches) {
        handleComplete();
        return;
      }
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (typeof document !== "undefined") {
        document.body.style.overflow = "";
      }
    };
  }, [handleComplete, handleSkip]);

  // Lock scroll while intro is active
  useEffect(() => {
    if (!isComplete && (pathname === "/" || !pathname)) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isComplete, pathname]);

  // GSAP Cinematic Timeline Orchestration
  useEffect(() => {
    if (isComplete || (pathname && pathname !== "/") || !containerRef.current) {
      return;
    }

    const container = containerRef.current;
    const ctx = gsap.context(() => {
      // Elements
      const act1 = container.querySelector("#act-1-brand");
      const emblem = container.querySelector("#knightos-emblem");
      const brandWordmark = container.querySelector("#brand-wordmark");
      const brandTagline = container.querySelector("#brand-tagline");
      const brandMeta = container.querySelectorAll(".brand-meta-item");

      const act2 = container.querySelector("#act-2-editorial");
      const editorialCols = container.querySelectorAll(".editorial-col");
      const editorialImgs = container.querySelectorAll(".editorial-img");
      const watermark = container.querySelector("#editorial-watermark");
      const captions = container.querySelectorAll(".look-caption");
      const progressBar = container.querySelector("#intro-progress-bar");

      // Initial positions & states
      gsap.set(container, { opacity: 1 });
      gsap.set(act1, { opacity: 1, scale: 1 });
      gsap.set(emblem, { opacity: 0, scale: 0.88, y: 15 });
      gsap.set(brandWordmark, { opacity: 0, y: 20, letterSpacing: "0.22em" });
      gsap.set(brandTagline, { opacity: 0, y: 12 });
      gsap.set(brandMeta, { opacity: 0 });

      gsap.set(act2, { opacity: 0 });
      gsap.set(editorialCols, {
        clipPath: "inset(100% 0% 0% 0%)",
      });
      gsap.set(editorialImgs, { scale: 1.08 });
      gsap.set(watermark, { opacity: 0, scale: 0.96, y: 15 });
      gsap.set(captions, { opacity: 0, y: 15 });
      gsap.set(progressBar, { width: "0%" });

      // Master Timeline: 0.5 seconds total (fast for Indian users)
      const tl = gsap.timeline({
        defaults: { ease: "power3.inOut" },
        onComplete: handleComplete,
      });

      timelineRef.current = tl;

      // Progress bar fill across the timeline
      tl.to(
        progressBar,
        {
          width: "100%",
          duration: 0.5,
          ease: "none",
        },
        0
      );

      // --- FAST BRAND REVEAL (0.0s – 0.4s) ---
      // 1. Authentic Knightos Crest fades in quick
      tl.to(
        emblem,
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.3,
          ease: "power2.out",
        },
        0.05
      );

      // 2. KNIGHTOS wordmark appears fast
      tl.to(
        brandWordmark,
        {
          opacity: 1,
          y: 0,
          letterSpacing: "0.36em",
          duration: 0.35,
          ease: "power2.out",
        },
        0.1
      );

      // 3. Tagline reveals
      tl.to(
        brandTagline,
        {
          opacity: 1,
          y: 0,
          duration: 0.25,
          ease: "power2.out",
        },
        0.2
      );

      // --- QUICK FADE OUT (0.4s – 0.5s) ---
      tl.to(
        act1,
        {
          opacity: 0,
          scale: 1.02,
          duration: 0.1,
          ease: "power2.in",
        },
        0.4
      );

      tl.to(
        container,
        {
          opacity: 0,
          duration: 0.1,
          ease: "power2.in",
        },
        0.45
      );
    }, container);

    return () => {
      ctx.revert();
      if (typeof document !== "undefined") {
        document.body.style.overflow = "";
      }
    };
  }, [isComplete, pathname, handleComplete]);

  // Only render on the homepage route `/`
  if (isComplete || (mounted && pathname && pathname !== "/")) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      id="intro-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Knightos Fashion Editorial Presentation"
      className="fixed inset-0 z-[9999] bg-[#070707] text-[#f5f3ee] select-none overflow-hidden flex flex-col justify-between"
    >
      {/* 1. Subtle Film Grain & Ambient Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_45%,rgba(185,28,28,0.16),rgba(0,0,0,0)_75%)] z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:28px_28px] opacity-40 z-10"
      />

      {/* 2. Top Editorial Header Bar */}
      <header className="relative z-30 w-full px-4 sm:px-6 md:px-10 py-4 md:py-6 flex items-center justify-between">
        {/* Left: Brand Category Badge */}
        <div className="flex items-center gap-2 text-[10px] md:text-xs font-mono font-medium tracking-[0.25em] text-white/70 uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
          <span>AUTUMN / WINTER 2026 ARCHIVE</span>
        </div>

        {/* Center: Editorial Runway Indicator (Desktop) */}
        <div className="hidden lg:flex items-center gap-2 text-[10px] font-mono tracking-[0.3em] text-white/40 uppercase">
          <span>LAT 28.5244° N // LON 77.1855° E</span>
          <span className="text-white/20">|</span>
          <span className="text-red-500 font-bold">EDITION 01</span>
        </div>

        {/* Right: Discreet Skip Control */}
        <button
          onClick={handleSkip}
          type="button"
          aria-label="Skip introduction"
          className="group relative flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/20 hover:border-white/60 text-white/90 hover:text-white transition-all duration-300 text-[10px] md:text-xs font-mono font-semibold tracking-[0.22em] uppercase backdrop-blur-md focus:outline-none focus:ring-1 focus:ring-white/50 active:scale-95"
        >
          <span>SKIP</span>
          <span className="hidden sm:inline text-white/40 text-[9px] group-hover:text-white/70">
            [ESC]
          </span>
          <svg
            className="w-3 h-3 text-white/70 group-hover:translate-x-0.5 transition-transform"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </header>

      {/* 3. Central Stage: Two Overlapping States (Act I and Act II) */}
      <div className="relative flex-1 w-full h-full flex items-center justify-center overflow-hidden">
        {/* --- ACT I: NOIR MONOLITH & BRAND IDENTITY REVEAL --- */}
        <div
          id="act-1-brand"
          className="absolute inset-0 flex flex-col items-center justify-center px-4 z-20 text-center"
        >
          {/* Authentic Knightos Shield / Crest Emblem */}
          <div
            id="knightos-emblem"
            className="relative w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 mb-6 flex items-center justify-center drop-shadow-[0_4px_24px_rgba(220,38,38,0.35)]"
          >
            <Image
              src="/logo-icon.png?v=11"
              alt="Knightos Authentic Shield Crest"
              fill
              priority
              className="object-contain filter brightness-110 drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]"
              sizes="(max-width: 768px) 80px, 96px"
            />
          </div>

          {/* Grand Brand Name with Controlled Tracking */}
          <h1
            id="brand-wordmark"
            className="font-montserrat font-black text-3xl sm:text-5xl md:text-7xl lg:text-8xl tracking-[0.24em] uppercase text-white drop-shadow-[0_4px_30px_rgba(0,0,0,0.9)]"
          >
            KNIGHTOS
          </h1>

          {/* Tagline: "WEAR YOUR LEGACY." in Editorial Serif */}
          <p
            id="brand-tagline"
            className="font-serif italic text-base sm:text-xl md:text-2xl lg:text-3xl tracking-[0.28em] md:tracking-[0.32em] uppercase text-red-500/90 mt-3 md:mt-4 drop-shadow-[0_2px_15px_rgba(185,28,28,0.4)]"
          >
            WEAR YOUR LEGACY.
          </p>

          {/* Metadata Sub-labels */}
          <div className="flex flex-wrap items-center justify-center gap-4 md:gap-8 mt-6 md:mt-8 text-[9px] md:text-xs font-mono tracking-[0.25em] text-white/50 uppercase">
            <span className="brand-meta-item">PREMIUM MEN&apos;S STREETWEAR</span>
            <span className="brand-meta-item hidden sm:inline text-white/20">•</span>
            <span className="brand-meta-item">HEAVYWEIGHT SILHOUETTES</span>
            <span className="brand-meta-item hidden sm:inline text-white/20">•</span>
            <span className="brand-meta-item text-red-400/80">NEW ERA ARCHIVE</span>
          </div>
        </div>

        {/* --- ACT II: FASHION EDITORIAL MULTI-COLUMN COMPOSITION --- */}
        <div
          id="act-2-editorial"
          className="absolute inset-0 w-full h-full flex flex-col justify-center z-15 overflow-hidden"
        >
          {/* Oversized Architectural Background/Foreground KNIGHTOS Typography */}
          <div
            id="editorial-watermark"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center z-25 overflow-hidden"
          >
            <span className="font-montserrat font-black text-[15vw] tracking-tighter uppercase text-white/[0.18] whitespace-nowrap select-none drop-shadow-[0_10px_40px_rgba(0,0,0,0.7)]">
              KNIGHTOS
            </span>
          </div>

          {/* Editorial Columns Grid:
              - Desktop: 4 columns side-by-side with hairline dividers
              - Mobile: 2 curated high-impact columns framed for narrow viewports
          */}
          <div className="relative w-full h-full grid grid-cols-2 md:grid-cols-4 divide-x divide-white/[0.08] overflow-hidden">
            {EDITORIAL_LOOKS.map((look, index) => {
              // On mobile, show first 2 looks to avoid squished layout
              const hideOnMobile = index >= 2;

              return (
                <div
                  key={look.id}
                  className={cn(
                    "editorial-col relative h-full w-full overflow-hidden flex flex-col justify-between p-3 sm:p-5 md:p-6 group select-none bg-neutral-950",
                    hideOnMobile && "hidden md:flex"
                  )}
                >
                  {/* Model Image Layer with subtle scale/pan */}
                  <div className="editorial-img absolute inset-0 w-full h-full">
                    <Image
                      src={look.src}
                      alt={look.alt}
                      fill
                      priority={index < 2}
                      className="object-cover object-center filter brightness-[0.92] contrast-[1.04]"
                      sizes="(max-width: 768px) 50vw, 25vw"
                    />
                    {/* Dark gradient vignettes for editorial depth & text legibility */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/40" />
                  </div>

                  {/* Top Column Look Badge */}
                  <div className="look-caption relative z-20 flex items-center justify-between text-[9px] sm:text-[10px] font-mono tracking-[0.25em] text-white/70 uppercase">
                    <span className="px-2 py-0.5 rounded bg-black/60 backdrop-blur-md border border-white/10">
                      LOOK {look.lookNumber}
                    </span>
                    <span className="text-red-500 font-bold">{look.gsm}</span>
                  </div>

                  {/* Bottom Column Garment Metadata */}
                  <div className="look-caption relative z-20 flex flex-col gap-1 text-left">
                    <span className="text-[8px] sm:text-[9px] font-mono tracking-[0.25em] text-red-400 font-semibold uppercase">
                      {look.category}
                    </span>
                    <h3 className="font-montserrat font-bold text-xs sm:text-sm md:text-base text-white tracking-wide uppercase leading-tight line-clamp-1">
                      {look.title}
                    </h3>
                    <p className="text-[8px] sm:text-[9px] font-mono tracking-[0.18em] text-white/60 uppercase">
                      {look.garment}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. Bottom Editorial Footer & Progress Bar */}
      <footer className="relative z-30 w-full px-4 sm:px-6 md:px-10 py-3 md:py-4 flex flex-col gap-2">
        <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-mono tracking-[0.25em] text-white/60 uppercase">
          <div className="flex items-center gap-3">
            <span className="text-white font-bold">KNIGHTOS STUDIO</span>
            <span className="hidden sm:inline text-white/30">•</span>
            <span className="hidden sm:inline text-white/50">ENGINEERED IN INDIA</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-serif italic text-white/90 text-xs sm:text-sm tracking-[0.2em]">
              WEAR YOUR LEGACY.
            </span>
          </div>
        </div>

        {/* Hairline Progress Bar */}
        <div className="relative w-full h-[2px] bg-white/15 overflow-hidden rounded-full">
          <div
            id="intro-progress-bar"
            className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-red-600 via-red-500 to-white rounded-full"
            style={{ width: "0%" }}
          />
        </div>
      </footer>
    </div>
  );
}
