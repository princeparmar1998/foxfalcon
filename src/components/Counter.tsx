"use client";

import React, { useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Register ScrollTrigger
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface CounterProps {
  value: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  className?: string;
  delay?: number;
  scrollTrigger?: boolean;
}

/**
 * Counter Component
 * Animated number counter for GSM, prices, edition numbers
 * Inspired by AOI's craftsmanship storytelling
 */
export function Counter({
  value,
  suffix = "",
  prefix = "",
  duration = 2,
  className,
  delay = 0,
  scrollTrigger = true,
}: CounterProps) {
  const counterRef = useRef<HTMLSpanElement>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!counterRef.current || hasAnimated.current) return;

    const counter = counterRef.current;

    const animate = () => {
      hasAnimated.current = true;

      const obj = { value: 0 };

      gsap.to(obj, {
        value: value,
        duration,
        delay,
        ease: "power2.out",
        onUpdate: () => {
          counter.textContent = `${prefix}${Math.round(obj.value)}${suffix}`;
        },
      });
    };

    if (scrollTrigger) {
      const trigger = ScrollTrigger.create({
        trigger: counter,
        start: "top 85%",
        onEnter: animate,
        once: true,
      });

      return () => {
        trigger.kill();
      };
    } else {
      animate();
    }
  }, [value, duration, delay, prefix, suffix, scrollTrigger]);

  return (
    <span ref={counterRef} className={cn("tabular-nums", className)}>
      {prefix}0{suffix}
    </span>
  );
}

/**
 * AnimatedCounterCard Component
 * Card with animated counter for craftsmanship metrics
 */
interface AnimatedCounterCardProps {
  icon: string;
  title: string;
  value: number;
  suffix?: string;
  description: string;
  className?: string;
}

export function AnimatedCounterCard({
  icon,
  title,
  value,
  suffix = "",
  description,
  className,
}: AnimatedCounterCardProps) {
  return (
    <div
      className={cn(
        "bg-[#f0f0f2]/80 dark:bg-card/50 border border-border/40",
        "rounded-[18px] p-4 md:p-5",
        "hover:shadow-md hover:-translate-y-1 transition-all duration-400 cursor-default",
        className
      )}
    >
      <div className="text-2xl mb-2">{icon}</div>
      <h3 className="text-sm font-bold text-foreground mb-1">{title}</h3>
      <div className="text-lg font-black text-primary mb-1">
        <Counter value={value} suffix={suffix} />
      </div>
      <p className="text-[11px] text-muted-foreground leading-relaxed">
        {description}
      </p>
    </div>
  );
}
