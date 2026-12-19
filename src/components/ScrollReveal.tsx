"use client";

import React, { useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Register ScrollTrigger
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  direction?: "up" | "down" | "left" | "right";
  delay?: number;
  duration?: number;
  stagger?: number;
  once?: boolean;
}

/**
 * ScrollReveal Component
 * Adds scroll-triggered reveal animations to children elements
 * Inspired by AOI's subtle, sophisticated entrance animations
 */
export function ScrollReveal({
  children,
  className,
  direction = "up",
  delay = 0,
  duration = 0.8,
  stagger = 0,
  once = true,
}: ScrollRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const childrenElements = Array.from(container.children);

    // Set initial state based on direction
    const initialState: gsap.TweenVars = {
      opacity: 0,
    };

    switch (direction) {
      case "up":
        initialState.y = 60;
        break;
      case "down":
        initialState.y = -60;
        break;
      case "left":
        initialState.x = 60;
        break;
      case "right":
        initialState.x = -60;
        break;
    }

    gsap.set(childrenElements, initialState);

    // Create timeline for reveal
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: container,
        start: "top 85%",
        end: "bottom 15%",
        toggleActions: once ? "play none none reverse" : "play none none none",
      },
    });

    tl.to(childrenElements, {
      opacity: 1,
      x: 0,
      y: 0,
      duration,
      delay,
      stagger,
      ease: "power3.out",
    });

    return () => {
      ScrollTrigger.getAll().forEach((trigger) => {
        if (trigger.trigger === container) {
          trigger.kill();
        }
      });
      tl.kill();
    };
  }, [direction, delay, duration, stagger, once]);

  return (
    <div ref={containerRef} className={cn("w-full", className)}>
      {children}
    </div>
  );
}

/**
 * StaggeredScrollReveal Component
 * For grids and lists that need staggered child animations
 */
interface StaggeredScrollRevealProps extends ScrollRevealProps {
  itemDelay?: number;
}

export function StaggeredScrollReveal({
  children,
  className,
  direction = "up",
  delay = 0,
  duration = 0.6,
  itemDelay = 0.1,
  once = true,
}: StaggeredScrollRevealProps) {
  return (
    <ScrollReveal
      className={className}
      direction={direction}
      delay={delay}
      duration={duration}
      stagger={itemDelay}
      once={once}
    >
      {children}
    </ScrollReveal>
  );
}
