"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import gsap from "gsap";

interface ParallaxCardProps {
  children: React.ReactNode;
  className?: string;
  intensity?: number; // Parallax intensity (0-1)
}

/**
 * ParallaxCard Component
 * Adds mouse-tracking parallax effect to cards
 * Inspired by AOI's sophisticated product card interactions
 */
export function ParallaxCard({
  children,
  className,
  intensity = 0.1,
}: ParallaxCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;

    const card = cardRef.current;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const moveX = (x - centerX) * intensity;
    const moveY = (y - centerY) * intensity;

    // Apply parallax to images within the card
    const images = card.querySelectorAll("img");
    images.forEach((img) => {
      gsap.to(img, {
        x: moveX,
        y: moveY,
        duration: 0.5,
        ease: "power2.out",
      });
    });
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (!cardRef.current) return;

    // Reset position on mouse leave
    const images = cardRef.current.querySelectorAll("img");
    images.forEach((img) => {
      gsap.to(img, {
        x: 0,
        y: 0,
        duration: 0.5,
        ease: "power2.out",
      });
    });
  };

  return (
    <div
      ref={cardRef}
      className={cn("relative overflow-hidden", className)}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
    >
      {children}
    </div>
  );
}

/**
 * ProductCard Component
 * Enhanced product card with parallax and sophisticated hover effects
 */
interface ProductCardProps {
  href: string;
  src: string;
  alt: string;
  tag?: string;
  title: string;
  subtitle?: string;
  cta?: string;
  className?: string;
}

export function ProductCard({
  href,
  src,
  alt,
  tag,
  title,
  subtitle,
  cta = "Shop Now",
  className,
}: ProductCardProps) {
  return (
    <ParallaxCard
      className={cn(
        "group relative aspect-[4/5] rounded-[11px] md:rounded-[13px]",
        "overflow-hidden bg-card border border-border/30",
        "shadow-md hover:shadow-xl transition-shadow duration-500",
        className
      )}
      intensity={0.08}
    >
      <a href={href} className="block w-full h-full">
        <Image
          src={src}
          alt={alt}
          fill
          className="object-cover img-zoom"
          sizes="(max-width: 768px) 100vw, 33vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
        {/* hover highlight tint */}
        <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/8 transition-colors duration-500" />
        <div className="absolute inset-x-6 bottom-6 flex flex-col text-white">
          {tag && (
            <span className="text-[10px] font-black uppercase tracking-widest text-primary mb-1">
              {tag}
            </span>
          )}
          <h3 className="text-2xl font-black uppercase tracking-tight">{title}</h3>
          {subtitle && (
            <p className="text-[11px] font-bold uppercase tracking-widest text-white/75 mt-1">
              {subtitle}
            </p>
          )}
          <span className="text-[11px] font-bold uppercase tracking-widest text-white/75 mt-1 flex items-center gap-1 group-hover:text-primary transition-colors duration-300">
            {cta}
            <svg
              className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </span>
        </div>
      </a>
    </ParallaxCard>
  );
}
