"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, Sparkles } from "lucide-react";

const heroSlides = [
  {
    id: 1,
    name: "OVERSIZED BOX FIT HOODIE",
    subtitle: "Heavyweight 520 GSM French Terry",
    category: "WINTER ARCHIVE // DROP 01",
    image: "/bluorng/drop_2.jpg",
    price: "₹1,899",
    fit: "Boxy Fit // Drop Shoulder",
    features: [
      "520 GSM Premium French Terry",
      "Signature Boxy Fit with Cropped Hem",
      "Double-layered hood with zero drawstrings",
      "Distressed vintage wash finish"
    ]
  },
  {
    id: 2,
    name: "WAFFLE KNIT CREWNECK",
    subtitle: "Textured Thermal Weave",
    category: "SIGNATURE SERIES",
    image: "/bluorng/drop_3.jpg",
    price: "₹1,499",
    fit: "Relaxed Fit // Textured Waffle",
    features: [
      "Heavy waffle thermal knit",
      "Ribbed collar & reinforced cuffs",
      "Breathable luxury cotton blend",
      "Minimalist tonal embroidery"
    ]
  },
  {
    id: 3,
    name: "BAGGY CARGO DENIM",
    subtitle: "Straight Fit with Baggy Drape",
    category: "DENIM PROJECT",
    image: "/bluorng/winter_lineup.jpg",
    price: "₹2,299",
    fit: "Straight Fit with Baggy Silhouette",
    features: [
      "14oz Heavyweight Raw Denim",
      "Custom utility pocketing",
      "Stacked ankle drape design",
      "Aged metallic hardware"
    ]
  },
  {
    id: 4,
    name: "RAGLAN STREETWEAR T-SHIRT",
    subtitle: "Premium Cotton Blend",
    category: "ESSENTIALS COLLECTION",
    image: "/bluorng/drop_1.jpg",
    price: "₹1,299",
    fit: "Raglan Sleeve // Straight Fit",
    features: [
      "Premium cotton blend construction",
      "Raglan shoulder seam for mobility",
      "Straight fit silhouette",
      "Embroidered branding detail"
    ]
  },
  {
    id: 5,
    name: "BAGGY JEANS - STRAIGHT FIT",
    subtitle: "14oz Raw Denim Drape",
    category: "DENIM PROJECT",
    image: "/bluorng/winter_lineup.jpg",
    price: "₹2,499",
    fit: "Straight Fit with Baggy",
    features: [
      "14oz Raw Selvedge Denim",
      "Straight fit with baggy drape",
      "Utility pocketing & tool loops",
      "Aged metallic hardware"
    ]
  },
  {
    id: 6,
    name: "OVERSIZED WAFFLE KNIT",
    subtitle: "Textured Thermal Weave",
    category: "SIGNATURE SERIES",
    image: "/bluorng/drop_3.jpg",
    price: "₹1,699",
    fit: "Oversized // Waffle Knit",
    features: [
      "Heavy waffle thermal knit",
      "Oversized silhouette for layering",
      "Ribbed collar & cuffs",
      "Breathable cotton blend"
    ]
  },
  {
    id: 7,
    name: "DOWNSHOULDER HOODIE",
    subtitle: "Vintage Washed Finish",
    category: "WINTER ARCHIVE // DROP 01",
    image: "/bluorng/drop_2.jpg",
    price: "₹2,199",
    fit: "Downshoulder // Oversized",
    features: [
      "520 GSM French Terry",
      "Downshoulder drop seam design",
      "Oversized fit for streetwear look",
      "Vintage washed finish"
    ]
  }
];

export function ForumStyleHero() {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const slide = heroSlides[currentSlide];

  return (
    <div className="relative w-full bg-neutral-950 min-h-[90vh] overflow-hidden flex items-center">
      {/* Background Image Carousel with Parallax & Zoom */}
      <AnimatePresence mode="wait">
        <motion.div
          key={slide.id}
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-0 w-full h-full"
        >
          <Image
            src={slide.image}
            alt={slide.name}
            fill
            priority
            className="object-cover object-center filter brightness-[0.85]"
            sizes="100vw"
          />
          {/* Multi-layer Gradient Overlays for Luxury Editorial Depth */}
          <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-neutral-950/80 via-transparent to-neutral-950/60" />
        </motion.div>
      </AnimatePresence>

      {/* Hero Content Container */}
      <div className="relative z-20 w-full max-w-7xl mx-auto px-6 md:px-12 lg:px-16 py-20 flex flex-col justify-end min-h-[85vh]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">

          {/* Left Column: Category & Title */}
          <div className="lg:col-span-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex items-center gap-3 mb-4"
            >
              <span className="px-3 py-1 bg-white/10 backdrop-blur-md border border-white/20 text-white text-[11px] font-semibold tracking-[0.25em] uppercase rounded-full">
                {slide.category}
              </span>
              <span className="hidden text-white/40 text-xs tracking-widest uppercase font-mono">
                {`// ${slide.fit}`}
              </span>
            </motion.div>

            <motion.h1
              key={`title-${slide.id}`}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="font-montserrat font-black text-4xl sm:text-6xl md:text-7xl lg:text-8xl text-white tracking-tighter uppercase mb-3 leading-[0.95]"
            >
              {slide.name}
            </motion.h1>

            <motion.p
              key={`sub-${slide.id}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-neutral-300 text-lg md:text-xl font-light tracking-wide mb-6"
            >
              {slide.subtitle}
            </motion.p>

            {/* Features Bullet List */}
            <motion.div
              key={`feat-${slide.id}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="flex flex-wrap gap-3 mb-8"
            >
              {slide.features.map((feature, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 px-3 py-1.5 bg-neutral-900/60 backdrop-blur-sm border border-neutral-800 text-neutral-300 text-xs tracking-wide rounded-md"
                >
                  <Sparkles className="w-3 h-3 text-amber-500/80" />
                  <span>{feature}</span>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right Column: Price & CTAs */}
          <div className="lg:col-span-4 flex flex-col lg:items-end justify-end">
            <motion.div
              key={`price-${slide.id}`}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="mb-6 lg:text-right"
            >
              <span className="text-neutral-400 text-xs uppercase tracking-widest block mb-1">Drop Price</span>
              <span className="text-white text-3xl md:text-4xl font-light tracking-tight">{slide.price}</span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="flex flex-col sm:flex-row lg:flex-col gap-3 w-full sm:w-auto"
            >
              <Link
                href="/shop"
                className="inline-flex items-center justify-center gap-3 px-8 py-4 bg-white text-neutral-950 text-xs font-bold tracking-[0.2em] uppercase hover:bg-neutral-200 transition-all shadow-2xl rounded-none"
              >
                <span>Acquire Drop</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
              <Link
                href="/custom-design"
                className="inline-flex items-center justify-center gap-3 px-8 py-4 bg-neutral-900/80 backdrop-blur-md border border-neutral-700 text-white text-xs font-bold tracking-[0.2em] uppercase hover:bg-neutral-800 transition-all rounded-none"
              >
                <span>Custom Studio</span>
              </Link>
            </motion.div>
          </div>
        </div>

        {/* Slide Indicators / Progress Bar */}
        <div className="flex items-center justify-between mt-12 pt-6 border-t border-neutral-800/80">
          <div className="flex items-center gap-3">
            {heroSlides.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`h-1 transition-all duration-500 rounded-full ${
                  currentSlide === index ? "w-16 bg-white" : "w-6 bg-white/30 hover:bg-white/50"
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
          <div className="text-white/40 text-xs font-mono tracking-widest">
            {`0${currentSlide + 1} // 0${heroSlides.length}`}
          </div>
        </div>
      </div>
    </div>
  );
}
