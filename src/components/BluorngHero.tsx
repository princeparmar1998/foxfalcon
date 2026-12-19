"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring } from "framer-motion";
import { ArrowRight } from "lucide-react";

const heroSlides = [
  {
    id: 1,
    image: "/bluorng/winter_lineup.jpg",
    brandBadge: "KNIGHTOS 2026",
    title: "PREMIUM STREETWEAR",
    subtitle: "AUTUMN / WINTER — MEN'S COLLECTION",
    ctaText: "Shop now",
    ctaLink: "/shop"
  },
  {
    id: 2,
    image: "/bluorng/hero_banner.jpg",
    brandBadge: "WINTER ARCHIVE",
    title: "NEW DROPS AVAILABLE",
    subtitle: "HEAVYWEIGHT & RELAXED FITS",
    ctaText: "Explore Collection",
    ctaLink: "/collections"
  }
];

const SLIDE_DURATION = 6000;

export function BluorngHero() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [progress, setProgress] = useState(0);
  const [scrollY, setScrollY] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Subtle parallax on mouse move
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 38, damping: 22 });
  const springY = useSpring(mouseY, { stiffness: 38, damping: 22 });

  // Scroll-based parallax effect
  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleMouse = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      mouseX.set(((e.clientX - rect.left) / rect.width - 0.5) * 16);
      mouseY.set(((e.clientY - rect.top) / rect.height - 0.5) * 9);
    };
    const el = containerRef.current;
    el?.addEventListener("mousemove", handleMouse);
    return () => el?.removeEventListener("mousemove", handleMouse);
  }, [mouseX, mouseY]);

  // Progress bar + auto-advance
  useEffect(() => {
    setProgress(0);
    const start = Date.now();
    let rafId: number;
    const tick = () => {
      const elapsed = Date.now() - start;
      setProgress(Math.min(elapsed / SLIDE_DURATION, 1));
      if (elapsed < SLIDE_DURATION) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    const timer = setTimeout(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, SLIDE_DURATION);
    return () => { clearTimeout(timer); cancelAnimationFrame(rafId); };
  }, [currentSlide]);

  const slide = heroSlides[currentSlide];

  return (
    <div className="w-full">
      <motion.div
        ref={containerRef}
        className="relative w-full overflow-hidden aspect-[16/9] md:aspect-[21/9] lg:aspect-[24/9] bg-neutral-900 shadow-2xl select-none group"
        style={{
          y: scrollY * 0.3, // Parallax effect on scroll
          opacity: Math.max(0, 1 - scrollY / 600), // Fade out as you scroll
        }}
      >

        {/* Background images with parallax */}
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 w-full h-full"
            style={{
              y: scrollY * 0.3, // Parallax effect on scroll
            }}
          >
            <motion.div
              className="absolute inset-[-3%] w-[106%] h-[106%]"
              style={{ x: springX, y: springY }}
            >
              <Image
                src={slide.image}
                alt={slide.title}
                fill
                priority
                className="object-cover object-center brightness-[0.88]"
                sizes="100vw"
              />
            </motion.div>

            {/* Cinematic multi-layer vignette */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-black/25 pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/30 via-transparent to-black/20 pointer-events-none" />
          </motion.div>
        </AnimatePresence>

        {/* Floating ambient depth orbs */}
        <div className="absolute top-[15%] left-[8%] w-72 h-72 rounded-full bg-primary/10 blur-[90px] pointer-events-none float-ambient opacity-50" />
        <div className="absolute bottom-[20%] right-[10%] w-52 h-52 rounded-full bg-sky-400/10 blur-[70px] pointer-events-none float-ambient opacity-35" style={{ animationDelay: "3.2s" }} />

        {/* Slide counter — top right */}
        <div className="absolute top-5 right-6 z-20 flex items-center gap-1 text-white/45 text-[10px] font-mono font-bold select-none">
          <span className="text-white/85">{String(currentSlide + 1).padStart(2, "0")}</span>
          <span className="mx-0.5">/</span>
          <span>{String(heroSlides.length).padStart(2, "0")}</span>
        </div>

        {/* Centered typography */}
        <div className="absolute inset-x-0 bottom-16 md:bottom-24 flex flex-col items-center justify-center text-center gap-2.5 z-20">
          <AnimatePresence mode="wait">
            <motion.div
              key={`text-${slide.id}`}
              initial={{ opacity: 0, y: 22, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: 0.18 }}
              className="flex flex-col items-center gap-2.5"
            >
              {/* Live badge pill */}
              <motion.span
                initial={{ opacity: 0, scale: 0.82 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.45, delay: 0.28 }}
                className="pill-badge bg-white/10 text-white/90 border border-white/20"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-primary blink-dot" />
                {slide.brandBadge}
              </motion.span>

              {/* Shining headline */}
              <h1 className="shine-text font-montserrat font-black text-3xl sm:text-4xl md:text-6xl lg:text-7xl tracking-tight uppercase drop-shadow-[0_4px_30px_rgba(0,0,0,0.9)]">
                {slide.title}
              </h1>

              {/* Subtitle */}
              <p className="text-white/70 text-[10px] md:text-xs font-semibold uppercase tracking-[0.28em] drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                {slide.subtitle}
              </p>

              {/* Glassmorphism CTA */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.48 }}
                className="mt-1"
              >
                <Link
                  href={slide.ctaLink}
                  className="group/cta inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white/12 hover:bg-white/20 backdrop-blur-md border border-white/22 text-white text-xs font-bold tracking-[0.14em] uppercase transition-all duration-300 hover:scale-105 active:scale-95 shadow-lg"
                >
                  {slide.ctaText}
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover/cta:translate-x-1" />
                </Link>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Animated progress-bar dot indicators */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2.5 z-20">
          {heroSlides.map((s, index) => (
            <button
              key={s.id}
              onClick={() => setCurrentSlide(index)}
              aria-label={`Go to slide ${index + 1}`}
              className="flex items-center"
            >
              {currentSlide === index ? (
                <span className="relative block w-10 h-1.5 rounded-full bg-white/25 overflow-hidden">
                  <motion.span
                    className="absolute inset-y-0 left-0 bg-white rounded-full"
                    style={{ width: `${progress * 100}%` }}
                  />
                </span>
              ) : (
                <span className="block w-1.5 h-1.5 rounded-full bg-white/40 hover:bg-white/70 transition-colors" />
              )}
            </button>
          ))}
        </div>

      </motion.div>
    </div>
  );
}
