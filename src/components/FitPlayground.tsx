"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Gauge, Shield, Zap } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

const f1Fits = [
  {
    id: "oversized",
    name: "OVERSIZED DROP-1",
    telemetry: "DRAPE: 98% | WEIGHT: 320GSM",
    image: "/bluorng/drop_1.jpg",
    speed: "MCL-38 SPEC",
  },
  {
    id: "boxy",
    name: "BOXY HOODIE",
    telemetry: "DRAPE: 94% | WEIGHT: 450GSM",
    image: "/bluorng/drop_2.jpg",
    speed: "AERO PROFILE",
  },
  {
    id: "raglan",
    name: "RAGLAN CUT",
    telemetry: "DRAPE: 96% | WEIGHT: 280GSM",
    image: "/bluorng/drop_3.jpg",
    speed: "FLEX DYNAMICS",
  },
  {
    id: "baggy",
    name: "BAGGY DENIM",
    telemetry: "DRAPE: 99% | WEIGHT: 500GSM",
    image: "/bluorng/drop_4.jpg",
    speed: "MAX STANCE",
  },
];

export function FitPlayground() {
  const [activeIndex, setActiveIndex] = useState(0);
  const currentFit = f1Fits[activeIndex];

  return (
    <section className="w-full px-3 md:px-5 lg:px-6 my-6 md:my-12">
      <div className="relative w-full rounded-[32px] md:rounded-[48px] overflow-hidden bg-black border border-[#FF8000]/30 shadow-[0_0_50px_rgba(255,128,0,0.15)] text-white">

        {/* F1 Carbon Fibre Pattern & Glow Background */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neutral-900 via-black to-black opacity-90 z-0" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#FF8000]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 p-6 md:p-12 lg:p-16 flex flex-col lg:flex-row items-center gap-10 lg:gap-16">

          {/* Left Column: F1 HUD Visor / Image Reveal with Telemetry */}
          <div className="w-full lg:w-1/2 flex flex-col items-center">
            <div className="relative w-full max-w-[420px] aspect-[3/4] rounded-3xl bg-neutral-950 border border-[#FF8000]/40 overflow-hidden shadow-2xl group">

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentFit.id}
                  initial={{ opacity: 0, scale: 1.05, filter: "brightness(1.5)" }}
                  animate={{ opacity: 1, scale: 1, filter: "brightness(1)" }}
                  exit={{ opacity: 0, scale: 0.95, filter: "brightness(0.5)" }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0"
                >
                  <Image
                    src={currentFit.image}
                    alt={currentFit.name}
                    fill
                    className="object-cover object-center"
                  />
                  {/* F1 HUD Scanning Overlay line */}
                  <motion.div
                    initial={{ top: "0%" }}
                    animate={{ top: ["0%", "100%", "0%"] }}
                    transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                    className="absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#FF8000] to-transparent shadow-[0_0_15px_#FF8000]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
                </motion.div>
              </AnimatePresence>

              {/* F1 HUD Corner Reticles */}
              <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-[#FF8000]" />
              <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-[#FF8000]" />
              <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-[#FF8000]" />
              <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-[#FF8000]" />

              {/* Telemetry HUD Badge */}
              <div className="absolute bottom-6 left-6 right-6 z-20 flex justify-between items-center bg-black/70 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/10">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#FF8000] animate-pulse" />
                  <span className="text-xs font-black tracking-widest text-white uppercase">{currentFit.speed}</span>
                </div>
                <span className="text-[10px] font-mono tracking-wider text-[#FF8000] bg-[#FF8000]/10 px-2.5 py-1 rounded-full border border-[#FF8000]/20">
                  {currentFit.telemetry}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: McLaren F1 Style Interactive Switcher & Details */}
          <div className="w-full lg:w-1/2 flex flex-col justify-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FF8000]/10 border border-[#FF8000]/30 w-max mb-6">
              <span className="w-2 h-2 rounded-full bg-[#FF8000] animate-ping" />
              <span className="text-[11px] font-black tracking-widest text-[#FF8000] uppercase">MCLAREN F1 DRIVER SPEC • LIVE TELEMETRY</span>
            </div>

            <h2 className="text-3xl md:text-5xl font-black uppercase tracking-tighter text-white font-montserrat italic">
              FIT <span className="text-[#FF8000]">TELEMETRY</span> LAB
            </h2>
            <p className="text-sm md:text-base text-neutral-400 mt-4 leading-relaxed font-sans">
              Inspired by high-performance aerodynamic engineering and precision tailoring. Select a fit profile to analyze drape dynamics and heavyweight structural specs.
            </p>

            {/* F1 Style Selector Grid */}
            <div className="grid grid-cols-2 gap-3 mt-8">
              {f1Fits.map((fit, idx) => (
                <button
                  key={fit.id}
                  onClick={() => setActiveIndex(idx)}
                  className={`relative text-left px-5 py-4 rounded-2xl transition-all duration-300 overflow-hidden border ${
                    activeIndex === idx
                      ? "bg-[#FF8000] text-black border-[#FF8000] shadow-[0_0_25px_rgba(255,128,0,0.4)] scale-[1.02]"
                      : "bg-neutral-900/80 text-white/80 border-white/10 hover:border-[#FF8000]/50 hover:bg-neutral-800"
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] font-mono tracking-widest opacity-80">{`0${idx + 1} // SPEC`}</span>
                    {activeIndex === idx && <span className="w-1.5 h-1.5 rounded-full bg-black animate-pulse" />}
                  </div>
                  <div className="text-sm font-black uppercase tracking-wider">{fit.name}</div>
                </button>
              ))}
            </div>

            {/* Action CTA */}
            <div className="mt-8 flex items-center gap-4">
              <Link
                href="/shop"
                className="inline-flex items-center gap-3 px-8 py-4 rounded-2xl bg-white text-black font-black uppercase tracking-widest text-xs hover:bg-[#FF8000] hover:text-white transition-all duration-300 shadow-xl group"
              >
                DEPLOY FIT <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <div className="text-xs font-mono text-neutral-500 uppercase tracking-widest">
                SYSTEM READY // 100% VERIFIED
              </div>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
}
