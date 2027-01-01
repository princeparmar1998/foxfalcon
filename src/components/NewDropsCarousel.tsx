"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Eye, ShoppingBag } from "lucide-react";
import { WishlistButton } from "@/components/WishlistButton";
import { ProductCard } from "@/components/ProductCard";
import { useCart } from "@/hooks/use-cart";
import { usePrefetchCatalog } from "@/hooks/use-queries";
import { cn } from "@/lib/utils";

export interface ProductItem {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  images: string[];
  category: string;
  badge?: string | null;
  sizes: string[];
  tagline?: string;
  href?: string;
  fitTag?: string;
}

interface NewDropsCarouselProps {
  products?: ProductItem[];
}

export function NewDropsCarousel({ products: initialProducts }: NewDropsCarouselProps) {
  const cart = useCart();
  const prefetchCatalog = usePrefetchCatalog();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [activeImageIndexes, setActiveImageIndexes] = useState<{ [key: string]: number }>({});
  const [selectedSizes, setSelectedSizes] = useState<{ [key: string]: string }>({});

  // Curated Luxury Men's Streetwear Drops with Multi-Image Assets
  const defaultProducts: ProductItem[] = [
    {
      id: "drop-1",
      name: "KNIGHTOS WASHED ASH CREWNECK",
      price: 3490,
      originalPrice: 4990,
      images: [
        "/bluorng/drop_1.jpg",
        "/bluorng/drop_1_alt.jpg"
      ],
      category: "Premium Cotton Crewneck",
      badge: "Best Seller",
      sizes: ["S", "M", "L", "XL", "XXL"],
      tagline: "Premium Quality",
      href: "/shop",
      fitTag: "Relaxed Fit // Textured Waffle"
    },
    {
      id: "drop-2",
      name: "KNIGHTOS STREET ARCHIVE HOODIE",
      price: 4290,
      originalPrice: 5990,
      images: [
        "/bluorng/drop_2.jpg",
        "/bluorng/drop_2_alt.jpg"
      ],
      category: "Premium Heavy Hoodie",
      badge: "New Drop",
      sizes: ["M", "L", "XL", "XXL"],
      tagline: "Warm & Comfy",
      href: "/shop",
      fitTag: "Boxy Fit // Drop Shoulder"
    },
    {
      id: "drop-3",
      name: "KNIGHTOS MAGENTA HEAVY KNIT",
      price: 3890,
      originalPrice: 5290,
      images: [
        "/bluorng/drop_3.jpg",
        "/bluorng/drop_3.jpg"
      ],
      category: "Premium Wool Blend Sweater",
      badge: "Limited Edition",
      sizes: ["S", "M", "L", "XL"],
      tagline: "Soft & Warm",
      href: "/shop",
      fitTag: "Oversized // Waffle Knit"
    },
    {
      id: "drop-4",
      name: "KNIGHTOS CREST RUGBY POLO",
      price: 2990,
      originalPrice: 3990,
      images: [
        "/bluorng/drop_4.jpg",
        "/bluorng/drop_4.jpg"
      ],
      category: "Premium Cotton Polo",
      badge: "Sold Out",
      sizes: ["S", "M", "L", "XL"],
      tagline: "Classic Style",
      href: "/shop",
      fitTag: "Raglan Sleeve // Straight Fit"
    },
    {
      id: "drop-5",
      name: "KNIGHTOS DISTRESSED ACID HOODIE",
      price: 4490,
      originalPrice: 6290,
      images: [
        "/bluorng/drop_2_alt.jpg",
        "/bluorng/drop_2.jpg"
      ],
      category: "Acid Wash Hoodie",
      badge: "Back in Stock",
      sizes: ["M", "L", "XL", "XXL"],
      tagline: "Unique Look",
      href: "/shop",
      fitTag: "Downshoulder // Oversized"
    },
    {
      id: "drop-6",
      name: "KNIGHTOS SIGNATURE MOTO CREW",
      price: 3690,
      originalPrice: 4890,
      images: [
        "/bluorng/drop_1_alt.jpg",
        "/bluorng/drop_1.jpg"
      ],
      category: "Premium Cotton T-Shirt",
      badge: "Drop 01",
      sizes: ["S", "M", "L", "XL"],
      tagline: "Street Ready",
      href: "/shop",
      fitTag: "Straight Fit with Baggy"
    }
  ];

  // Keep existing showcase cards intact and add any Admin-marked Featured products at the front
  const products =
    initialProducts && initialProducts.length > 0
      ? [...initialProducts, ...defaultProducts]
      : defaultProducts;

  // Auto-scroll effect: Holds/pauses when hovered!
  useEffect(() => {
    if (isHovered) return; // Hold on hover!

    const interval = setInterval(() => {
      const container = scrollContainerRef.current;
      if (!container) return;

      const maxScroll = container.scrollWidth - container.clientWidth;
      if (container.scrollLeft >= maxScroll - 10) {
        container.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        const firstCard = container.firstElementChild as HTMLElement;
        const scrollDistance = (firstCard?.clientWidth || 320) + 16;
        container.scrollBy({ left: scrollDistance, behavior: "smooth" });
      }
    }, 3800);

    return () => clearInterval(interval);
  }, [isHovered]);

  const handleScrollLeft = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const firstCard = container.firstElementChild as HTMLElement;
    const scrollDistance = (firstCard?.clientWidth || 320) + 16;
    container.scrollBy({ left: -scrollDistance, behavior: "smooth" });
  };

  const handleScrollRight = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const firstCard = container.firstElementChild as HTMLElement;
    const scrollDistance = (firstCard?.clientWidth || 320) + 16;
    const maxScroll = container.scrollWidth - container.clientWidth;
    if (container.scrollLeft >= maxScroll - 10) {
      container.scrollTo({ left: 0, behavior: "smooth" });
    } else {
      container.scrollBy({ left: scrollDistance, behavior: "smooth" });
    }
  };

  const switchProductImage = (productId: string, imageIndex: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveImageIndexes(prev => ({ ...prev, [productId]: imageIndex }));
  };

  const handleSelectSize = (productId: string, size: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedSizes(prev => ({ ...prev, [productId]: size }));
  };

  const handleAddToCart = (product: ProductItem, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const size = selectedSizes[product.id] || product.sizes[0] || "L";
    cart.addItem({
      id: `${product.id}-${size}`,
      name: `${product.name} (${size})`,
      price: product.price,
      image: product.images[0],
      quantity: 1,
      size: size
    });
  };

  return (
    <section className="w-full px-3 md:px-5 lg:px-6">
      <div className="w-full">
        
        {/* Carousel Header Row */}
        <div className="flex items-center justify-between mb-4 md:mb-5 px-0.5">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary blink-dot" />
              <span className="text-[10px] font-black uppercase tracking-[0.25em] text-primary">
                New Arrivals
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground font-sans mt-0.5">
              Latest drop
            </h2>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3 shrink-0">

            <button
              onClick={handleScrollLeft}
              aria-label="Previous products"
              className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-[#f0f0f2] hover:bg-[#e4e4e7] dark:bg-card dark:hover:bg-muted text-foreground flex items-center justify-center transition-all duration-200 active:scale-90 shadow-sm hover:scale-110"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              onClick={handleScrollRight}
              aria-label="Next products"
              className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-[#f0f0f2] hover:bg-[#e4e4e7] dark:bg-card dark:hover:bg-muted text-foreground flex items-center justify-center transition-all duration-200 active:scale-90 shadow-sm hover:scale-110"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <Link
              href="/shop?sort=newest"
              onMouseEnter={prefetchCatalog}
              onTouchStart={prefetchCatalog}
              className="px-5 py-2 rounded-full bg-[#f0f0f2] hover:bg-[#e4e4e7] dark:bg-card dark:hover:bg-muted text-xs md:text-sm font-semibold text-foreground transition-all duration-200 shadow-sm hover:scale-105 active:scale-95 ml-1 hidden sm:inline-block"
            >
              Discover more
            </Link>
          </div>
        </div>

        {/* Scrollable Track: Holds on mouse hover! */}
        <div
          ref={scrollContainerRef}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="flex gap-3 md:gap-4 lg:gap-5 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth no-scrollbar select-none"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              className="snap-start min-w-[76vw] sm:min-w-[42vw] md:min-w-[30vw] lg:min-w-[calc(25%-15px)]"
            />
          ))}
        </div>

      </div>
    </section>
  );
}
