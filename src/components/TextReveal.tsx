"use client";

import React, { useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Register ScrollTrigger
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface TextRevealProps {
  children: string;
  className?: string;
  delay?: number;
  stagger?: number;
  duration?: number;
  scrollTrigger?: boolean;
}

/**
 * TextReveal Component
 * Adds letter-by-letter reveal animation to text
 * Inspired by AOI's elegant typography animations
 */
export function TextReveal({
  children,
  className,
  delay = 0,
  stagger = 0.03,
  duration = 0.6,
  scrollTrigger = true,
}: TextRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const text = children;
    const letters = text.split("");

    // Split text into span elements
    container.innerHTML = letters
      .map((letter) => {
        if (letter === " ") {
          return `<span class="inline-block opacity-0 translate-y-8">&nbsp;</span>`;
        }
        return `<span class="inline-block opacity-0 translate-y-8">${letter}</span>`;
      })
      .join("");

    const spanElements = Array.from(container.querySelectorAll("span"));

    // Animation timeline
    const tl = gsap.timeline({
      scrollTrigger: scrollTrigger
        ? {
            trigger: container,
            start: "top 85%",
            toggleActions: "play none none reverse",
          }
        : undefined,
    });

    tl.to(spanElements, {
      opacity: 1,
      y: 0,
      duration,
      delay,
      stagger,
      ease: "power3.out",
    });

    return () => {
      if (scrollTrigger) {
        ScrollTrigger.getAll().forEach((trigger) => {
          if (trigger.trigger === container) {
            trigger.kill();
          }
        });
      }
      tl.kill();
    };
  }, [children, delay, stagger, duration, scrollTrigger]);

  return (
    <div ref={containerRef} className={cn(className)}>
      {children}
    </div>
  );
}

/**
 * TextLineReveal Component
 * Reveals text line-by-line for paragraphs
 */
interface TextLineRevealProps {
  children: string;
  className?: string;
  delay?: number;
  stagger?: number;
  duration?: number;
}

export function TextLineReveal({
  children,
  className,
  delay = 0,
  stagger = 0.15,
  duration = 0.8,
}: TextLineRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const lines = children.split("\n");

    // Split text into line elements
    container.innerHTML = lines
      .map((line) => {
        return `<div class="opacity-0 translate-y-6">${line}</div>`;
      })
      .join("");

    const lineElements = Array.from(container.querySelectorAll("div"));

    // Animation timeline
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: container,
        start: "top 85%",
        toggleActions: "play none none reverse",
      },
    });

    tl.to(lineElements, {
      opacity: 1,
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
  }, [children, delay, stagger, duration]);

  return (
    <div ref={containerRef} className={cn(className)}>
      {children}
    </div>
  );
}
