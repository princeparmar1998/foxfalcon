import fs from "fs";
import path from "path";
import { ForumStyleHero } from "@/components/ForumStyleHero";
import { HeroAmbientAudio } from "@/components/HeroAmbientAudio";
import { NewDropsCarousel } from "@/components/NewDropsCarousel";
import { ShowrailRack } from "@/components/ShowrailRack";
import { KnightosCinematicIntro } from "@/components/KnightosCinematicIntro";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { getCachedProducts } from "@/lib/queries";
import { ScrollReveal, StaggeredScrollReveal } from "@/components/ScrollReveal";
import { ScrollProgress } from "@/components/ScrollProgress";
import { ProductCard } from "@/components/ParallaxCard";
import { TextReveal } from "@/components/TextReveal";
import { AnimatedCounterCard } from "@/components/Counter";

export const dynamic = "force-dynamic";

export default async function Home() {
  const dbProducts = await getCachedProducts();
  const hasHeroAudio = fs.existsSync(
    path.join(process.cwd(), "public", "audio", "hero-theme.mp3")
  );

  const flagshipStores = [
    {
      name: "Knightos Flagship Boutique",
      location: "Studio & Retail Space, Upper Ground Floor",
      image: "/bluorng/knightos_store_real.jpg",
      mapUrl: "https://maps.google.com/?q=Knightos+Store"
    }
  ];

  const featuredDrops = dbProducts
    .filter((p) => p.isFeatured)
    .map((p) => {
      const stockSizes =
        p.stockGroup?.items?.map((i) => i.size?.name) ||
        p.stocks?.map((s) => s.size?.name) ||
        [];
      const uniqueSizes = Array.from(
        new Set(stockSizes.filter((s): s is string => Boolean(s)))
      );
      return {
        id: p.id,
        name: p.name,
        price: Number(p.price),
        images: p.images && p.images.length > 0 ? p.images : ["/bluorng/drop_1.jpg"],
        category: p.category?.name || "Streetwear",
        badge: "New Drop",
        sizes: uniqueSizes.length > 0 ? uniqueSizes : ["S", "M", "L", "XL"],
        href: `/shop/${p.id}`,
      };
    });

  return (
    <div className="flex flex-col gap-12 sm:gap-14 md:gap-20 pb-0 w-full overflow-x-clip pt-[82px] sm:pt-[90px] md:pt-[98px]">
      {/* Scroll Progress Indicator */}
      <ScrollProgress />

      {/* Cinematic Intro */}
      {/* <KnightosCinematicIntro /> */}

      {/* 1. Hero - Forum Style */}
      <ForumStyleHero />

      {/* Seamless scroll-aware ambient music (uses public/audio/hero-theme.mp3 if present, else live infinite F-minor synth) */}
      <HeroAmbientAudio
        src={hasHeroAudio ? "/audio/hero-theme.mp3" : undefined}
        heroVolume={0.65}
        scrolledVolume={0.25}
        crossfadeSec={2.6}
      />

      {/* 2. New Drops Carousel */}
      <ScrollReveal delay={0.1}>
        <NewDropsCarousel products={featuredDrops} />
      </ScrollReveal>

      {/* 2.5. Interactive Showrail Rack */}
      <ScrollReveal delay={0.15} direction="up">
        <ShowrailRack
          products={dbProducts.map((p) => ({
            id: p.id,
            name: p.name,
            price: Number(p.price),
            images: p.images,
            category: p.category ? { name: p.category.name } : null,
          }))}
        />
      </ScrollReveal>

      {/* 3. Curated Silhouettes grid */}
      <ScrollReveal delay={0.3} direction="up">
        <section className="w-full px-3 md:px-5 lg:px-6">
          <div className="w-full">
            <div className="flex items-center justify-between mb-4 md:mb-5 px-0.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">
                    Premium Quality
                  </span>
                </div>
                <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground font-sans mt-0.5">
                  Curated Silhouettes
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">Premium cotton with relaxed fits for everyday comfort.</p>
              </div>
              <Link
                href="/collections"
                className="text-xs md:text-sm font-semibold text-primary hover:underline flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                All collections <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <StaggeredScrollReveal itemDelay={0.1}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-5">

                {[
                  {
                    href: "/shop?category=t-shirts",
                    src: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=800&auto=format&fit=crop",
                    alt: "Men's Oversized Streetwear Tees",
                    tag: "Premium Cotton",
                    title: "Oversized Tees",
                    cta: "Shop Men's Tees"
                  },
                  {
                    href: "/shop?category=hoodies",
                    src: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?q=80&w=800&auto=format&fit=crop",
                    alt: "Men's Heavyweight Fleece Hoodies",
                    tag: "Warm & Comfy",
                    title: "Heavyweight Hoodies",
                    cta: "Shop Men's Hoodies"
                  },
                  {
                    href: "/custom-design",
                    src: "https://images.unsplash.com/photo-1551028719-00167b16eac5?q=80&w=800&auto=format&fit=crop",
                    alt: "Creator Lab Custom Apparel",
                    tag: "Creator Lab",
                    title: "Custom Blanks",
                    cta: "Design Your Own"
                  }
                ].map((item) => (
                  <ProductCard
                    key={item.href}
                    href={item.href}
                    src={item.src}
                    alt={item.alt}
                    tag={item.tag}
                    title={item.title}
                    cta={item.cta}
                  />
                ))}

              </div>
            </StaggeredScrollReveal>
          </div>
        </section>
      </ScrollReveal>

      {/* 5. Flagship Walk-in Stores */}
      <ScrollReveal delay={0.4} direction="up">
        <section className="w-full px-3 md:px-5 lg:px-6 my-2 md:my-4">
          <div className="w-full">

            <div className="flex items-center justify-between mb-4 md:mb-5 px-0.5">
              <div>
                <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground font-sans">
                  Walk-in Stores
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">Visit our flagship boutiques to experience the heavy fabrics and tailoring in person.</p>
              </div>
              <Link href="/stores" className="text-xs md:text-sm font-semibold text-primary hover:underline flex items-center gap-1 shrink-0 whitespace-nowrap">
                All locations <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <StaggeredScrollReveal itemDelay={0.1}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-5">
                {flagshipStores.map((store) => (
                  <div
                    key={store.name}
                    className="group flex flex-col rounded-[22px] overflow-hidden bg-card border border-border/40 shadow-sm hover:shadow-xl transition-all duration-500"
                  >
                    <div className="relative aspect-[16/11] w-full overflow-hidden bg-muted">
                      <Image
                        src={store.image}
                        alt={store.name}
                        fill
                        className="object-cover object-[center_55%] img-zoom"
                        sizes="(max-width: 768px) 100vw, 33vw"
                      />
                      {/* Glass tag on image */}
                      <div className="absolute bottom-3 left-3 glass-card rounded-xl px-3 py-1.5 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-400 blink-dot" />
                        <span className="text-[10px] font-bold text-foreground uppercase tracking-wider">Open Now</span>
                      </div>
                    </div>

                    <div className="p-4 md:p-5 flex flex-col justify-between flex-1 gap-3.5">
                      <div>
                        <h3 className="text-sm md:text-base font-bold text-foreground">
                          {store.name}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-2">
                          {store.location}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2.5 border-t border-border/40">
                        <a
                          href={store.mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-foreground hover:text-primary underline underline-offset-4 flex items-center gap-1 transition-colors"
                        >
                          Get Direction <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </StaggeredScrollReveal>

          </div>
        </section>
      </ScrollReveal>

      {/* 6. Why Our Prices — value props */}
      <ScrollReveal delay={0.5} direction="up">
        <section className="w-full px-3 md:px-5 lg:px-6">
          <div className="w-full">
            <div className="flex items-center justify-between mb-4 md:mb-5 px-0.5">
              <div>
                <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground font-sans">
                  Why Our Prices?
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">Premium quality that lasts longer than fast fashion.</p>
              </div>
            </div>

            <StaggeredScrollReveal itemDelay={0.1}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                <AnimatedCounterCard
                  icon="🧵"
                  title="Premium Cotton"
                  value={100}
                  suffix="%"
                  description="100% combed cotton — softer, stronger, and doesn't pill after washes"
                />
                <AnimatedCounterCard
                  icon="⚖️"
                  title="Heavyweight Fabric"
                  value={520}
                  suffix=" GSM"
                  description="380–520 GSM — thick fabric that holds shape and feels premium"
                />
                <AnimatedCounterCard
                  icon="🏭"
                  title="Made in India"
                  value={100}
                  suffix="%"
                  description="Ethically manufactured in India with fair wages and quality control"
                />
                <AnimatedCounterCard
                  icon="♻️"
                  title="Lasts 3+ Years"
                  value={3}
                  suffix="+ Years"
                  description="Not fast fashion — invest in quality that wears well over time"
                />
              </div>
            </StaggeredScrollReveal>
          </div>
        </section>
      </ScrollReveal>

      {/* 7. Secure Payment trust badges */}
      <ScrollReveal delay={0.6} direction="up">
        <section className="w-full px-3 md:px-5 lg:px-6">
          <div className="w-full rounded-[22px] bg-[#f0f0f2]/80 dark:bg-card/50 border border-border/40 px-5 md:px-8 py-4 hover:shadow-md transition-shadow duration-300">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-center md:text-left">
                <h3 className="text-xs md:text-sm font-bold text-foreground">
                  100% Secure Payments
                </h3>
                <p className="text-[10px] md:text-xs text-muted-foreground mt-0.5">
                  Pay with confidence using your preferred method
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 md:gap-6">
                {[
                  { bg: "bg-green-600", label: "COD", name: "Cash on Delivery" },
                  { bg: "bg-purple-600", label: "UPI", name: "UPI / GPay / PhonePe" },
                  { bg: "bg-blue-600", label: "CARD", name: "Credit / Debit Card" },
                  { bg: "bg-orange-500", label: "NB", name: "Net Banking" },
                ].map((pay) => (
                  <div key={pay.label} className="flex items-center gap-2">
                    <div className={`w-8 h-5 ${pay.bg} rounded flex items-center justify-center text-white text-[8px] font-bold shadow-sm`}>
                      {pay.label}
                    </div>
                    <span className="text-[10px] md:text-xs font-semibold text-foreground">{pay.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* 8. SEO / popular searches strip */}
      <ScrollReveal delay={0.7} direction="up">
        <section className="w-full px-3 md:px-5 lg:px-6">
          <div className="w-full rounded-[22px] bg-[#f0f0f2]/80 dark:bg-card/50 border border-border/40 px-5 md:px-8 py-5 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-center md:text-left">
              <h3 className="text-xs md:text-sm font-bold text-foreground">
                Premium Men&apos;s Streetwear — Quality You Can Feel
              </h3>
              <span className="text-[11px] text-muted-foreground underline cursor-pointer hover:text-foreground transition-colors">
                India&apos;s Premium Men&apos;s Streetwear Brand. Read more...
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:gap-4 text-xs font-semibold text-muted-foreground">
              <span className="text-foreground w-full sm:w-auto text-center">Popular searches:</span>
              {[
                { href: "/shop?category=t-shirts", label: "Men's Oversized Tees" },
                { href: "/shop?category=hoodies", label: "Heavyweight Hoodies" },
                { href: "/collections", label: "Autumn/Winter Drops" },
                { href: "/custom-design", label: "Custom Men's Blanks" },
              ].map((link, i, arr) => (
                <span key={link.href} className="flex items-center gap-3 sm:gap-4">
                  <Link
                    href={link.href}
                    className="rounded-full bg-background/70 px-3 py-1 sm:rounded-none sm:bg-transparent sm:p-0 border border-border/40 sm:border-none hover:text-foreground transition-colors whitespace-nowrap"
                  >
                    {link.label}
                  </Link>
                  {i < arr.length - 1 && <span className="hidden sm:inline opacity-25">|</span>}
                </span>
              ))}
            </div>
          </div>
        </section>
      </ScrollReveal>

    </div>
  );
}
