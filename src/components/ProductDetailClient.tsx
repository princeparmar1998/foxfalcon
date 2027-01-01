"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  Share2,
  Star,
  Truck,
  Plus,
  Minus,
  Loader2,
  Ruler,
  MapPin,
  CheckCircle2,
  XCircle,
  Flame,
  Eye,
  Clock,
  BadgeCheck,
  Package,
  RotateCcw,
  Lock,
  ShieldCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useCart } from "@/hooks/use-cart";
import { useWishlist } from "@/hooks/use-wishlist";
import { useQueryClient } from "@tanstack/react-query";
import { invalidateReviewCaches, useProductReviewsQuery } from "@/hooks/use-queries";
import { reviewsApi } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { ProductCard } from "@/components/ProductCard";

interface ProductDetailClientProps {
  product: any;
  initialReviews: any[];
  recommendations: any[];
  params: { id: string };
}

const COLOR_NAME_MAP: Record<string, string> = {
  "deep navy": "#1B2A4A",
  "navy blue": "#1E3A5F",
  "navy": "#1E3A5F",
  "off white": "#F5F2EB",
  "ivory": "#F8F5EF",
  "cream": "#EFE6D5",
  "sand": "#D8CBB8",
  "beige": "#D9CCB8",
  "charcoal": "#2B2D31",
  "carbon black": "#1A1A1E",
  "jet black": "#0F0F12",
  "matte black": "#1C1C20",
  "obsidian": "#111216",
  "ivory white": "#FAF7F0",
  "pure white": "#FFFFFF",
  "warm sand": "#D8CBB8",
  "midnight": "#181C26",
  "slate blue": "#4A6278",
  "emerald": "#1B5E3F",
  "coral": "#E06D6D",
  "dusty purple": "#7D6B8E",
  "olive green": "#556B2F",
  "forest green": "#1E4229",
  "alpine moss": "#1E4229",
  "sage green": "#7E9480",
  "sky blue": "#38BDF8",
  "royal blue": "#2563EB",
  "wine": "#5B1221",
  "burgundy": "#6E1326",
  "maroon": "#6E1326",
  "rust": "#B7472A",
  "terracotta": "#C85A32",
  "heather grey": "#9CA3AF",
  "ash grey": "#B2B7BD",
  "grey": "#6B7280",
  "gray": "#6B7280",
  "white": "#FFFFFF",
  "black": "#111114",
};

function resolveSwatchColor(name: string): string {
  const key = name.trim().toLowerCase();
  if (COLOR_NAME_MAP[key]) return COLOR_NAME_MAP[key];
  if (key.startsWith("#") || key.startsWith("rgb")) return key;
  return key.replace(/\s+/g, "");
}

export default function ProductDetailClient({
  product: initialProduct,
  initialReviews,
  recommendations: initialRecommendations,
  params
}: ProductDetailClientProps) {
  const cart = useCart();
  const wishlist = useWishlist();

  const [product, setProduct] = useState<any>(initialProduct);
  const [loading, setLoading] = useState(false);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [shippingOpen, setShippingOpen] = useState(false);
  const [recommendations, setRecommendations] = useState<any[]>(initialRecommendations);
  const thumbStripRef = useRef<HTMLDivElement>(null);
  const [galleryHovered, setGalleryHovered] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const addToCartRef = useRef<HTMLDivElement>(null);

  // Pincode Checker
  const [pincode, setPincode] = useState("");
  const [pincodeResult, setPincodeResult] = useState<null | { available: boolean; deliveryDate: string; freeShipping: boolean; cod: boolean }>(null);
  const [checkingPincode, setCheckingPincode] = useState(false);

  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const reviewsQuery = useProductReviewsQuery(params.id, initialReviews);
  const reviews: any[] = reviewsQuery.data ?? initialReviews;
  const loadingReviews = reviewsQuery.isFetching;

  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [isReviewFormOpen, setIsReviewFormOpen] = useState(false);

  const fetchReviews = async () => {
    invalidateReviewCaches(queryClient, params.id);
    await reviewsQuery.refetch();
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ratingInput < 1 || ratingInput > 5 || !commentInput.trim()) {
      showToast.error("Please provide a valid rating and comment.");
      return;
    }

    try {
      setSubmittingReview(true);
      if (editingReviewId) {
        await reviewsApi.update(product.id, { rating: ratingInput, comment: commentInput });
        showToast.success("Review updated successfully!");
      } else {
        await reviewsApi.create(product.id, { rating: ratingInput, comment: commentInput });
        showToast.success("Review submitted successfully!");
      }
      setCommentInput("");
      setRatingInput(5);
      setEditingReviewId(null);
      setIsReviewFormOpen(false);
      fetchReviews();
    } catch (err: any) {
      console.error(err);
      showToast.error("Failed to submit review", err?.response?.data || err);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleReviewDelete = async () => {
    if (!confirm("Are you sure you want to delete your review?")) return;

    try {
      setSubmittingReview(true);
      await reviewsApi.delete(product.id);
      showToast.success("Review deleted successfully!");
      fetchReviews();
    } catch (err) {
      console.error(err);
      showToast.error("Could not delete review", err);
    } finally {
      setSubmittingReview(false);
    }
  };

  // Synchronize dynamic server page props with client states
  useEffect(() => {
    if (initialProduct) {
      setProduct(initialProduct);
      if (initialProduct.sizes && initialProduct.sizes.length > 0 && !selectedSize) {
        setSelectedSize(initialProduct.sizes[0]);
      }
      if (initialProduct.colors && initialProduct.colors.length > 0 && !selectedColor) {
        setSelectedColor(initialProduct.colors[0]);
      }
    }
    setRecommendations(initialRecommendations);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id, initialProduct, initialRecommendations]);

  useEffect(() => {
    if (product && product.colors && product.colors.length > 0 && selectedColor) {
      const idx = product.colors.indexOf(selectedColor);
      const productImages = product.images || [];
      if (idx !== -1 && idx < productImages.length) {
        setSelectedImage(idx);
      }
    }
  }, [selectedColor, product]);

  // Scroll detection for sticky bar
  useEffect(() => {
    const handleScroll = () => {
      if (addToCartRef.current) {
        const rect = addToCartRef.current.getBoundingClientRect();
        setShowStickyBar(rect.bottom < 0);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handlePincodeCheck = () => {
    if (pincode.length !== 6 || !/^\d{6}$/.test(pincode)) {
      showToast.error("Please enter a valid 6-digit pincode");
      return;
    }
    setCheckingPincode(true);
    setPincodeResult(null);
    // We ship all over India - standard delivery 3-5 business days
    setTimeout(() => {
      const today = new Date();
      today.setDate(today.getDate() + 4);
      const options: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" };
      setPincodeResult({
        available: true,
        deliveryDate: today.toLocaleDateString("en-IN", options),
        freeShipping: true,
        cod: true,
      });
      setCheckingPincode(false);
    }, 800);
  };

  useEffect(() => {
    if (galleryHovered || !product || !product.images || product.images.length <= 1) return;

    const interval = setInterval(() => {
      setSelectedImage((prev) => (prev + 1) % product.images.length);
    }, 4000); // cycle every 4 seconds

    return () => clearInterval(interval);
  }, [galleryHovered, product]);

  const variantStocks: Array<{ color: string; hexCode?: string | null; size: string; quantity: number }> =
    Array.isArray(product?.stocks) ? product.stocks : [];

  const getVariantQty = (sizeVal: string, colorVal: string): number => {
    if (variantStocks.length === 0) return product?.inventory ?? 99;
    const exact = variantStocks.find(
      (s) =>
        (!sizeVal || s.size === sizeVal) &&
        (!colorVal || s.color === colorVal)
    );
    return exact ? exact.quantity : 0;
  };

  const selectedVariantQty = getVariantQty(selectedSize, selectedColor);
  const isSelectedOutOfStock = variantStocks.length > 0 && selectedVariantQty <= 0;

  // Keep selected size available when color changes (if any size is in stock)
  useEffect(() => {
    if (variantStocks.length === 0 || !selectedColor || !product?.sizes?.length) return;
    if (getVariantQty(selectedSize, selectedColor) <= 0) {
      const nextAvail = product.sizes.find((sz: string) => getVariantQty(sz, selectedColor) > 0);
      if (nextAvail && nextAvail !== selectedSize) {
        setSelectedSize(nextAvail);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedColor, product?.id]);

  const cartItemId = `${product?.id}-${selectedSize || 'nosize'}-${selectedColor || 'nocolor'}`;

  const isAddedToCart = cart.items.some(
    (item) => item.id === cartItemId
  );

  const handleAddToCart = () => {
    if (!product) return;
    if (!selectedSize && product.sizes && product.sizes.length > 0) {
      showToast.error("Please select a size first");
      return;
    }
    if (!selectedColor && product.colors && product.colors.length > 0) {
      showToast.error("Please select a color first");
      return;
    }
    if (isSelectedOutOfStock) {
      showToast.error(`Size ${selectedSize} (${selectedColor}) is currently out of stock`);
      return;
    }

    if (isAddedToCart) {
      cart.removeItem(cartItemId);
      return;
    }

    cart.addItem({
      id: cartItemId,
      productId: product.id,
      name: product.name,
      price: product.price,
      image: product.images?.[0] || "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=800&auto=format&fit=crop",
      quantity: quantity,
      size: selectedSize || undefined,
      color: selectedColor || undefined,
    });
  };

  const handleBuyNow = () => {
    if (!product) return;
    if (!selectedSize && product.sizes && product.sizes.length > 0) {
      showToast.error("Please select a size first");
      return;
    }
    if (!selectedColor && product.colors && product.colors.length > 0) {
      showToast.error("Please select a color first");
      return;
    }
    if (isSelectedOutOfStock) {
      showToast.error(`Size ${selectedSize} (${selectedColor}) is currently out of stock`);
      return;
    }

    if (!isAddedToCart) {
      cart.addItem({
        id: cartItemId,
        productId: product.id,
        name: product.name,
        price: product.price,
        image: product.images?.[0] || "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=800&auto=format&fit=crop",
        quantity: quantity,
        size: selectedSize || undefined,
        color: selectedColor || undefined,
      });
    }

    window.location.href = "/checkout";
  };

  if (loading) {
    return (
      <div className="min-h-screen py-40 flex flex-col items-center justify-center gap-4 text-muted-foreground bg-background">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
        <span className="font-bold uppercase tracking-widest text-xs">Loading Garment Details...</span>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container px-6 mx-auto pt-40 pb-20 text-center space-y-6 bg-background">
        <h1 className="text-4xl font-black tracking-tighter">GARMENT NOT FOUND</h1>
        <p className="text-muted-foreground max-w-md mx-auto">
          The streetwear product you are looking for does not exist or has been removed from our inventory.
        </p>
        <Button asChild size="lg" className="bg-primary hover:bg-primary/90 font-bold px-10 h-14 mt-4">
          <Link href="/shop">Back to Shop</Link>
        </Button>
      </div>
    );
  }

  const images = product.images && product.images.length > 0
    ? product.images
    : ["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=800&auto=format&fit=crop"];

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        showToast.success("Product link copied");
      }
    } catch {}
  };

  const scrollThumbsNext = () => {
    if (thumbStripRef.current) {
      thumbStripRef.current.scrollBy({ left: 180, behavior: "smooth" });
    } else if (images.length > 1) {
      setSelectedImage((prev) => (prev + 1) % images.length);
    }
  };

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  return (
    <div className="w-full px-4 sm:px-6 lg:px-[10%] pt-28 sm:pt-32 pb-20 bg-background text-foreground">
      {/* Subtle Back Link */}
      <Link
        href="/shop"
        className="inline-flex items-center text-xs font-medium text-muted-foreground hover:text-foreground mb-6 sm:mb-8 transition-colors group"
      >
        <ChevronLeft className="w-3.5 h-3.5 mr-1 group-hover:-translate-x-0.5 transition-transform" />
        Back to Shop
      </Link>

      {/* Minimal 2-Column Editorial Layout (Knightos Ivory / Sanded Oatmeal / Charcoal / Burnt Orange) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 xl:gap-16 items-start">
        {/* LEFT COLUMN: Clean Main Photo + Minimal Horizontal Thumbnail Strip */}
        <div className="lg:col-span-6 space-y-3.5 lg:sticky lg:top-28">
          <motion.div
            key={selectedImage}
            initial={{ opacity: 0.72 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            onMouseEnter={() => setGalleryHovered(true)}
            onMouseLeave={() => setGalleryHovered(false)}
            className="relative aspect-[5/4] sm:aspect-[1/0.92] w-full rounded-2xl overflow-hidden bg-[#F0ECE3] dark:bg-[#171E29] cursor-zoom-in group"
          >
            <Image
              src={images[selectedImage]}
              alt={product.name}
              fill
              sizes="(max-width: 1024px) 100vw, 560px"
              className="object-contain p-6 sm:p-10 transition-transform duration-500 ease-out group-hover:scale-105"
              priority
            />
          </motion.div>

          {/* Horizontal Thumbnail Strip with minimal floating Next arrow */}
          {images.length > 1 && (
            <div className="relative">
              <div
                ref={thumbStripRef}
                className="flex items-center gap-3 overflow-x-auto no-scrollbar scroll-smooth pr-12"
                style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
              >
                {images.map((img: string, index: number) => {
                  const isActive = selectedImage === index;
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setSelectedImage(index)}
                      aria-label={`View photo ${index + 1}`}
                      className={cn(
                        "relative w-[78px] h-[68px] sm:w-[96px] sm:h-[82px] shrink-0 rounded-xl overflow-hidden bg-[#F0ECE3] dark:bg-[#171E29] transition-all duration-200 border",
                        isActive
                          ? "border-foreground ring-1 ring-foreground/20 opacity-100"
                          : "border-transparent opacity-70 hover:opacity-100"
                      )}
                    >
                      <Image
                        src={img}
                        alt={`${product.name} view ${index + 1}`}
                        fill
                        sizes="110px"
                        className="object-contain p-2"
                      />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={scrollThumbsNext}
                aria-label="Next photos"
                className="absolute right-0 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-background/95 border border-border/80 text-foreground shadow-sm hover:border-foreground/40 flex items-center justify-center transition-all"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Open Airy Minimal Details (Zero box clutter) */}
        <div className="lg:col-span-6 space-y-5">
          {/* Category + Rating whisper line */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
              <span className="uppercase tracking-[0.18em]">
                {product.category?.name || "Knightos"}
              </span>
              {avgRating && (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-primary text-primary" />
                  <span className="text-foreground font-semibold">{avgRating}</span>
                  <span>({reviews.length})</span>
                </span>
              )}
            </div>

            <h1 className="text-[28px] sm:text-[34px] xl:text-[38px] font-semibold tracking-[-0.02em] leading-[1.16] text-foreground">
              {product.name}
            </h1>
          </div>

          {/* Minimal Color Swatches directly under title */}
          {product.colors && product.colors.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              {product.colors.map((color: string) => {
                const isSelected = selectedColor === color;
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    title={color}
                    aria-label={`Select color ${color}`}
                    className={cn(
                      "w-7 h-7 rounded-full flex items-center justify-center transition-all",
                      isSelected
                        ? "ring-2 ring-foreground/30 ring-offset-2 ring-offset-background scale-105"
                        : "hover:scale-105"
                    )}
                  >
                    <span
                      className="w-6 h-6 rounded-full border border-black/15 dark:border-white/20"
                      style={{ backgroundColor: resolveSwatchColor(color) }}
                    />
                  </button>
                );
              })}
            </div>
          )}

          {/* Price Row + Share & Favorites square outline buttons */}
          <div className="flex items-center justify-between gap-4 pt-1">
            <div>
              <p className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                ₹{product.price.toLocaleString("en-IN")}
              </p>
              {variantStocks.length > 0 && selectedSize && (
                <p
                  className={cn(
                    "text-[11px] font-medium mt-0.5",
                    isSelectedOutOfStock
                      ? "text-red-500"
                      : selectedVariantQty <= 3
                        ? "text-primary"
                        : "text-emerald-600 dark:text-emerald-400"
                  )}
                >
                  {isSelectedOutOfStock
                    ? `Size ${selectedSize} is out of stock`
                    : selectedVariantQty <= 3
                      ? `Only ${selectedVariantQty} left in stock`
                      : `In stock (${selectedVariantQty} available)`}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleShare}
                aria-label="Share product"
                title="Share"
                className="w-10 h-10 rounded-lg border border-border bg-transparent hover:border-foreground/50 text-foreground flex items-center justify-center transition-colors"
              >
                <Share2 className="w-4 h-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() =>
                  wishlist.toggleItem({
                    id: product.id,
                    name: product.name,
                    price: product.price,
                    image: images[0],
                  })
                }
                aria-label="Save to favorites"
                title="Favorites"
                className={cn(
                  "w-10 h-10 rounded-lg border bg-transparent flex items-center justify-center transition-colors",
                  wishlist.isInWishlist(product.id)
                    ? "border-primary text-primary bg-primary/5"
                    : "border-border text-foreground hover:border-foreground/50"
                )}
              >
                <Heart
                  className={cn(
                    "w-4 h-4",
                    wishlist.isInWishlist(product.id) && "fill-primary text-primary"
                  )}
                  strokeWidth={1.75}
                />
              </button>
            </div>
          </div>

          {/* Clean Side-by-Side Dropdowns: Size | Color */}
          {((product.sizes && product.sizes.length > 0) ||
            (product.colors && product.colors.length > 0)) && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-3">
                {product.sizes && product.sizes.length > 0 && (
                  <div className="relative">
                    <select
                      value={selectedSize}
                      onChange={(e) => setSelectedSize(e.target.value)}
                      aria-label="Select Size"
                      style={{ WebkitAppearance: "none", MozAppearance: "none", appearance: "none" }}
                      className="w-full h-11 appearance-none bg-none rounded-lg border border-border bg-background px-3.5 pr-9 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary transition-colors cursor-pointer"
                    >
                      <option value="">Size</option>
                      {product.sizes.map((size: string) => {
                        const szQty = getVariantQty(size, selectedColor);
                        const outOfStock = variantStocks.length > 0 && szQty <= 0;
                        return (
                          <option key={size} value={size} disabled={outOfStock}>
                            {outOfStock ? `${size} — Out of stock` : `Size ${size}`}
                          </option>
                        );
                      })}
                    </select>
                    <ChevronDown className="pointer-events-none w-4 h-4 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                )}

                {product.colors && product.colors.length > 0 && (
                  <div className="relative">
                    <select
                      value={selectedColor}
                      onChange={(e) => setSelectedColor(e.target.value)}
                      aria-label="Select Color"
                      style={{ WebkitAppearance: "none", MozAppearance: "none", appearance: "none" }}
                      className="w-full h-11 appearance-none bg-none rounded-lg border border-border bg-background px-3.5 pr-9 text-sm text-foreground capitalize focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary transition-colors cursor-pointer"
                    >
                      <option value="">Color</option>
                      {product.colors.map((color: string) => (
                        <option key={color} value={color} className="capitalize">
                          {color}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none w-4 h-4 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                )}
              </div>

              {product.sizes && product.sizes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground hover:text-primary transition-colors"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  Size guide
                </button>
              )}
            </div>
          )}

          {/* Minimal Accordion: Shipping information + Delivery/COD Checker */}
          <div className="border-y border-border/70">
            <button
              type="button"
              onClick={() => setShippingOpen((prev) => !prev)}
              aria-expanded={shippingOpen}
              className="w-full py-3.5 flex items-center justify-between text-xs sm:text-sm font-medium text-foreground hover:text-primary transition-colors"
            >
              <span>Shipping information</span>
              <ChevronDown
                className={cn(
                  "w-4 h-4 text-muted-foreground transition-transform duration-200",
                  shippingOpen && "rotate-180"
                )}
              />
            </button>

            <AnimatePresence initial={false}>
              {shippingOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="overflow-hidden"
                >
                  <div className="pb-4 space-y-3.5">
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 text-primary" /> Free shipping ₹999+
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <RotateCcw className="w-3.5 h-3.5 text-primary" /> 7-day easy returns
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-primary" /> 100% authentic
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        onKeyDown={(e) => e.key === "Enter" && handlePincodeCheck()}
                        placeholder="Enter 6-digit pincode"
                        aria-label="Enter 6-digit pincode"
                        className="flex-1 h-9 rounded-lg border border-border bg-background px-3 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary transition-colors font-mono"
                        maxLength={6}
                      />
                      <Button
                        type="button"
                        onClick={handlePincodeCheck}
                        disabled={checkingPincode || pincode.length !== 6}
                        className="h-9 px-4 text-xs font-semibold bg-foreground hover:bg-foreground/90 text-background rounded-lg"
                      >
                        {checkingPincode ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Check"}
                      </Button>
                    </div>

                    {pincodeResult && (
                      <div
                        className={cn(
                          "rounded-lg px-3 py-2 text-[11px] flex items-center gap-2 border",
                          pincodeResult.available
                            ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                            : "bg-red-500/5 border-red-500/20 text-red-600 dark:text-red-400"
                        )}
                      >
                        {pincodeResult.available ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Est. delivery by <strong>{pincodeResult.deliveryDate}</strong>
                              {pincodeResult.cod ? " · COD available" : ""}
                            </span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Delivery not available for this pincode</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Equal 50/50 Action Buttons (aligned with Size | Color grid above; quantity handled at checkout/cart) */}
          <div ref={addToCartRef} className="grid grid-cols-2 gap-3 pt-1">
            {isAddedToCart ? (
              <Button
                type="button"
                onClick={() => cart.openCart()}
                className="h-11 w-full text-xs sm:text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                View in cart
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleAddToCart}
                disabled={isSelectedOutOfStock}
                className="h-11 w-full text-xs sm:text-sm font-semibold rounded-lg bg-[#111114] hover:bg-[#27272E] dark:bg-white dark:hover:bg-neutral-200 text-white dark:text-[#111114] transition-colors disabled:opacity-50"
              >
                {isSelectedOutOfStock ? "Out of stock" : "Add to cart"}
              </Button>
            )}

            <Button
              type="button"
              onClick={handleBuyNow}
              disabled={isSelectedOutOfStock}
              className="h-11 w-full rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-semibold tracking-wide transition-colors disabled:opacity-50"
            >
              {isSelectedOutOfStock ? "Out of stock" : "Buy Now"}
            </Button>
          </div>
        </div>
      </div>

      {/* Tabs Section - Full Width Below Desktop Layout */}
      <div className="mt-20">
        <Tabs defaultValue="details" className="w-full">
          <TabsList className="bg-transparent border-b border-border w-full justify-start rounded-none h-auto p-0 gap-8">
            <TabsTrigger value="details" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 py-3 text-xs font-black uppercase tracking-widest bg-transparent border-none">Details</TabsTrigger>
            <TabsTrigger value="material" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 py-3 text-xs font-black uppercase tracking-widest bg-transparent border-none">Material & Care</TabsTrigger>
            <TabsTrigger value="reviews" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 py-3 text-xs font-black uppercase tracking-widest bg-transparent border-none">Reviews ({reviews.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="details" className="pt-8 text-muted-foreground leading-relaxed text-sm whitespace-pre-wrap">
            {product.description || "Designed for the ultimate streetwear enthusiast, this garment offers a premium silhouette that's both comfortable and cutting-edge."}
          </TabsContent>
          <TabsContent value="material" className="pt-8 text-muted-foreground leading-relaxed text-sm">
            <ul className="list-disc list-inside space-y-2 uppercase text-[10px] tracking-wider font-bold">
              <li>100% Combed Cotton</li>
              <li>240 GSM Heavyweight Premium Fabric</li>
              <li>Bio-washed and Pre-shrunk</li>
              <li>Wash cold, hang dry for best results</li>
            </ul>
          </TabsContent>
          <TabsContent value="reviews" className="pt-8">
            <div className="flex flex-col lg:flex-row gap-12">
              {/* Rating Stats Summary */}
              <div className="lg:w-80 space-y-6 shrink-0">
                <Card className="p-6 border border-border bg-card shadow-md dark:shadow-black/40">
                  <div className="text-center space-y-2">
                    <span className="text-5xl font-black text-primary font-mono">
                      {reviews.length > 0
                        ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
                        : "0.0"}
                    </span>
                    <div className="flex justify-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const avg = reviews.length > 0 ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length) : 0;
                        return (
                          <Star
                            key={star}
                            className={cn(
                              "w-5 h-5",
                              star <= Math.round(avg) ? "fill-primary text-primary" : "text-muted-foreground"
                            )}
                          />
                        );
                      })}
                    </div>
                    <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
                      Based on {reviews.length} customer {reviews.length === 1 ? "review" : "reviews"}
                    </p>
                  </div>

                  <div className="mt-6 space-y-2">
                    {[5, 4, 3, 2, 1].map((stars) => {
                      const count = reviews.filter((r) => r.rating === stars).length;
                      const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
                      return (
                        <div key={stars} className="flex items-center gap-3 text-xs">
                          <span className="w-3 font-bold font-mono">{stars}</span>
                          <Star className="w-3.5 h-3.5 text-primary fill-primary shrink-0" />
                          <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-primary" style={{ width: `${percentage}%` }} />
                          </div>
                          <span className="w-8 text-right font-mono text-muted-foreground">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                {session ? (
                  !reviews.some((r) => r.userId === session.user?.id) ? (
                    <Button
                      onClick={() => {
                        setEditingReviewId(null);
                        setRatingInput(5);
                        setCommentInput("");
                        setIsReviewFormOpen(true);
                      }}
                      className="w-full bg-primary hover:bg-primary/95 text-primary-foreground font-bold h-12 uppercase tracking-wider text-xs rounded-xl"
                    >
                      Write a Review
                    </Button>
                  ) : (
                    <Card className="p-4 border-border bg-muted/10 flex flex-col gap-3">
                      <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider text-center">You have reviewed this garment</p>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={() => {
                            const userReview = reviews.find((r) => r.userId === session.user?.id);
                            if (userReview) {
                              setEditingReviewId(userReview.id);
                              setRatingInput(userReview.rating);
                              setCommentInput(userReview.comment);
                              setIsReviewFormOpen(true);
                            }
                          }}
                          className="flex-1 border-2 font-bold h-10 text-[10px] uppercase tracking-wider"
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={handleReviewDelete}
                          className="flex-1 bg-destructive/10 text-destructive hover:bg-destructive/25 font-bold h-10 text-[10px] uppercase tracking-wider"
                        >
                          Delete
                        </Button>
                      </div>
                    </Card>
                  )
                ) : (
                  <Card className="p-4 border-border bg-muted/20 text-center space-y-2">
                    <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Want to share your feedback?</p>
                    <Button asChild variant="outline" className="w-full border-2 font-bold text-xs uppercase h-10">
                      <Link href="/login">Login to Write Review</Link>
                    </Button>
                  </Card>
                )}
              </div>

              {/* Reviews List */}
              <div className="flex-grow space-y-6">
                {reviews.length === 0 ? (
                  <div className="py-12 text-center bg-muted/10 rounded-3xl border border-border/50">
                    <p className="text-muted-foreground text-sm uppercase tracking-wider font-bold">No reviews yet.</p>
                    <p className="text-xs text-muted-foreground mt-1">Be the first to review this product!</p>
                    {session && (
                      <Button
                        onClick={() => setIsReviewFormOpen(true)}
                        className="mt-4 bg-primary hover:bg-primary/90 text-xs font-black uppercase tracking-wider"
                      >
                        Write a Review
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {reviews.map((review) => (
                      <Card key={review.id} className="p-6 border-border bg-card/10 hover:border-primary/20 transition-all relative group">
                        <div className="flex justify-between items-start mb-3">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center font-black text-primary text-xs shrink-0">
                                {(review.user?.name || "C")[0].toUpperCase()}
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-black text-sm uppercase tracking-tight">{review.user?.name || "Customer"}</span>
                                  <span className="flex items-center gap-0.5 bg-green-500/10 border border-green-500/20 rounded-md px-1.5 py-0.5">
                                    <BadgeCheck className="w-3 h-3 text-green-500" />
                                    <span className="text-[9px] font-black uppercase tracking-wider text-green-600 dark:text-green-400">Verified Buyer</span>
                                  </span>
                                  {review.userId === session?.user?.id && (
                                    <Badge className="bg-primary/10 text-primary border-none text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5">My Review</Badge>
                                  )}
                                </div>
                                <div className="flex gap-0.5 mt-0.5">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                      key={star}
                                      className={cn(
                                        "w-3.5 h-3.5",
                                        star <= review.rating ? "fill-primary text-primary" : "text-muted-foreground"
                                      )}
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                          <span className="text-[10px] text-muted-foreground font-semibold font-mono shrink-0">
                            {new Date(review.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap pl-10">
                          {review.comment}
                        </p>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Size Guide Dialog */}
      <Dialog open={sizeGuideOpen} onOpenChange={setSizeGuideOpen}>
        <DialogContent className="sm:max-w-[500px] bg-background border-border text-foreground">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black uppercase tracking-tighter">Garment Size Guide</DialogTitle>
            <DialogDescription>
              Refer to our measurement table to find your perfect street fit.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-border">
                  <TableHead className="font-black uppercase tracking-widest text-xs">Size</TableHead>
                  <TableHead className="font-black uppercase tracking-widest text-xs">Chest (Inches)</TableHead>
                  <TableHead className="font-black uppercase tracking-widest text-xs">Length (Inches)</TableHead>
                  <TableHead className="font-black uppercase tracking-widest text-xs">Shoulder (Inches)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[
                  { size: "XS", chest: "38", length: "26", shoulder: "17" },
                  { size: "S", chest: "40", length: "27", shoulder: "18" },
                  { size: "M", chest: "42", length: "28", shoulder: "19" },
                  { size: "L", chest: "44", length: "29", shoulder: "20" },
                  { size: "XL", chest: "46", length: "30", shoulder: "21" },
                  { size: "XXL", chest: "48", length: "31", shoulder: "22" },
                  { size: "3XL", chest: "50", length: "32", shoulder: "23" },
                ].map((row) => (
                  <TableRow key={row.size} className="border-border hover:bg-muted/30">
                    <TableCell className="font-black text-primary">{row.size}</TableCell>
                    <TableCell className="font-bold">{row.chest}"</TableCell>
                    <TableCell className="font-bold">{row.length}"</TableCell>
                    <TableCell className="font-bold">{row.shoulder}"</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <p className="text-[10px] text-muted-foreground mt-4 italic">
              * Measurements are approximate. Our garments are pre-shrunk for the optimal oversized boxy fit.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Review Dialog */}
      <Dialog open={isReviewFormOpen} onOpenChange={setIsReviewFormOpen}>
        <DialogContent className="sm:max-w-[450px] bg-background border-border text-foreground">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black uppercase tracking-tighter">
              {editingReviewId ? "EDIT YOUR REVIEW" : "WRITE A REVIEW"}
            </DialogTitle>
            <DialogDescription>
              {editingReviewId
                ? "Update your ratings and thoughts for this streetwear garment."
                : "Share your experience with this garment to help other shoppers."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReviewSubmit} className="space-y-6 pt-4">
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Garment Rating *</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingInput(star)}
                    className="transition-transform active-scale hover:scale-110"
                  >
                    <Star
                      className={cn(
                        "w-8 h-8",
                        star <= ratingInput ? "fill-primary text-primary" : "text-muted-foreground/40"
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Your Thoughts *</label>
              <textarea
                className="w-full min-h-[120px] rounded-xl border border-border bg-muted/30 px-3 py-2 text-sm focus-visible:outline-none text-foreground focus-visible:ring-1 focus-visible:ring-primary/50 focus-visible:border-primary"
                placeholder="Write your review here... Is the sizing accurate? How is the fabric quality?"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                required
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsReviewFormOpen(false)}
                className="border-2 font-bold"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submittingReview} className="bg-primary hover:bg-primary/95 text-primary-foreground font-bold px-6">
                {submittingReview ? <Loader2 className="w-4 h-4 animate-spin" /> : "Submit Review"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Similar Items & Cross-Selling Recommendations */}
      {product && recommendations.filter((p) => p.categoryId === product.categoryId && p.id !== product.id && !p.name?.startsWith("[DELETED]")).length > 0 && (
        <div className="mt-24 border-t border-border/40 pt-16">
          <div className="flex flex-col mb-8">
            <span className="text-primary text-[10px] font-black uppercase tracking-[0.2em] mb-1">Complete your look</span>
            <h2 className="text-2xl font-black uppercase tracking-tighter">Similar Items</h2>
          </div>
          <div className="grid gap-2.5 sm:gap-3.5 md:gap-4 lg:gap-5 grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4">
            {recommendations
              .filter((p) => p.categoryId === product.categoryId && p.id !== product.id && !p.name?.startsWith("[DELETED]"))
              .slice(0, 4)
              .map((item: any) => (
                <div key={item.id} className="mx-[2.5%]">
                  <ProductCard
                    product={{
                      id: item.id,
                      name: item.name,
                      price: item.price,
                      images: item.images,
                      category: item.category,
                      badge: item.inventory <= 0 ? "Sold Out" : null,
                      isFeatured: item.isFeatured,
                      sizes: item.sizes,
                      inventory: item.inventory,
                      createdAt: item.createdAt,
                    }}
                    onSimilarClick={(p) => {
                      // Navigate to product detail
                      window.location.href = `/shop/${p.id}`;
                    }}
                  />
                </div>
              ))}
          </div>
        </div>
      )}

      {product && recommendations.filter((p) => p.id !== product.id && p.categoryId !== product.categoryId && !p.name?.startsWith("[DELETED]")).length > 0 && (
        <div className="mt-20 border-t border-border/40 pt-16">
          <div className="flex flex-col mb-8">
            <span className="text-primary text-[10px] font-black uppercase tracking-[0.2em] mb-1">Others are checking</span>
            <h2 className="text-2xl font-black uppercase tracking-tighter">Customers Also Bought</h2>
          </div>
          <div className="grid gap-2.5 sm:gap-3.5 md:gap-4 lg:gap-5 grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4">
            {recommendations
              .filter((p) => p.id !== product.id && p.categoryId !== product.categoryId && !p.name?.startsWith("[DELETED]"))
              .slice(0, 4)
              .map((item: any) => (
                <div key={item.id} className="mx-[2.5%]">
                  <ProductCard
                    product={{
                      id: item.id,
                      name: item.name,
                      price: item.price,
                      images: item.images,
                      category: item.category,
                      badge: item.inventory <= 0 ? "Sold Out" : null,
                      isFeatured: item.isFeatured,
                      sizes: item.sizes,
                      inventory: item.inventory,
                      createdAt: item.createdAt,
                    }}
                    onSimilarClick={(p) => {
                      // Navigate to product detail
                      window.location.href = `/shop/${p.id}`;
                    }}
                  />
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Mobile Sticky Add to Cart Bar */}
      <AnimatePresence>
        {showStickyBar && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed bottom-0 left-0 right-0 z-50 md:hidden"
          >
            <div className="bg-background/95 backdrop-blur-xl border-t border-border shadow-2xl px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-black uppercase tracking-tight truncate">{product?.name}</p>
                  <p className="text-sm font-black text-primary font-mono">₹{product ? product.price.toFixed(0) : ""}</p>
                </div>
                <div className="flex gap-2">
                  {isAddedToCart ? (
                    <Button
                      type="button"
                      onClick={() => cart.openCart()}
                      className="h-11 px-5 text-xs font-black uppercase tracking-wider rounded-xl bg-green-600 hover:bg-green-700 text-white"
                    >
                      View Cart
                    </Button>
                  ) : (
                    <Button
                      onClick={handleAddToCart}
                      className="h-11 px-5 text-xs font-black uppercase tracking-wider rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                      <ShoppingBag className="w-4 h-4 mr-1.5" /> Add to Bag
                    </Button>
                  )}
                  <Button
                    onClick={handleBuyNow}
                    className="h-11 px-4 text-xs font-black uppercase tracking-wider rounded-xl bg-black hover:bg-black/90 dark:bg-white dark:text-black text-white"
                  >
                    Buy Now
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
