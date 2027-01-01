"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, ShoppingBag, Sparkles, Ruler } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { WishlistButton } from "@/components/WishlistButton";
import { useCart } from "@/hooks/use-cart";
import { usePrefetchProduct } from "@/hooks/use-queries";
import { cn } from "@/lib/utils";
import { showToast } from "@/lib/toast";
import { SizeChartModal } from "@/components/SizeChartModal";

export interface ProductCardItem {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  images: string[];
  category?: string | { id?: string; name?: string };
  badge?: string | null;
  sizes?: string[];
  tagline?: string;
  href?: string;
  inventory?: number;
  isFeatured?: boolean;
  createdAt?: string | Date;
  fitTag?: string;
}

interface ProductCardProps {
  product: ProductCardItem;
  className?: string;
  onSimilarClick?: (product: ProductCardItem) => void;
}

export function ProductCard({ product, className, onSimilarClick }: ProductCardProps) {
  const cart = useCart();
  const prefetchProduct = usePrefetchProduct();
  const [isHovered, setIsHovered] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isSizeChartOpen, setIsSizeChartOpen] = useState(false);

  const sizes = product.sizes && product.sizes.length > 0 ? product.sizes : ["S", "M", "L", "XL"];
  const [selectedSize, setSelectedSize] = useState(sizes[0] || "L");

  const images = product.images && product.images.length > 0
    ? product.images
    : ["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=800&auto=format&fit=crop"];

  const hasMultipleImages = images.length > 1;
  const currentImgIndex = activeImageIndex !== 0 ? activeImageIndex : isHovered && hasMultipleImages ? 1 : 0;
  const activeImage = images[currentImgIndex] || images[0];

  const categoryName = typeof product.category === "object"
    ? product.category?.name || "Streetwear"
    : product.category || "Streetwear";

// Apply clothing fit taxonomy references per user directive
const fitReferences: Record<string, string> = {
  "Boxy Fit": "Boxy Fit // Drop Shoulder",
  "Relaxed Fit": "Relaxed Fit // Textured Waffle",
  "Straight Fit with Baggy": "Straight Fit with Baggy Silhouette",
  "Raglan Sleeve": "Raglan Sleeve // Straight Fit",
  "Oversized": "Oversized // Waffle Knit",
  "Downshoulder": "Downshoulder // Oversized",
};

const fitTag = product.fitTag
  ? fitReferences[product.fitTag] || product.fitTag
  : null;

  const originalPrice = product.originalPrice ?? Math.round(product.price * 1.35);
  const discountPct = originalPrice ? Math.round((1 - product.price / originalPrice) * 100) : 0;

  const isOutOfStock = typeof product.inventory === "number" ? product.inventory <= 0 : product.badge === "Sold Out";
  const badge = isOutOfStock
    ? "Sold Out"
    : product.badge || (product.isFeatured ? "Featured" : null);

  const productHref = product.href || `/shop/${product.id}`;

  const switchProductImage = (index: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveImageIndex(index);
  };

  const handleSelectSize = (size: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedSize(size);
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isOutOfStock) {
      showToast.error("This garment is currently sold out");
      return;
    }

    const cartItemId = `${product.id}-${selectedSize || "nosize"}-nocolor`;
    cart.addItem({
      id: cartItemId,
      productId: product.id,
      name: product.name,
      price: product.price,
      image: images[0],
      quantity: 1,
      size: selectedSize,
    });
  };

  return (
    <motion.div
      onHoverStart={() => {
        setIsHovered(true);
        prefetchProduct(product.id, productHref);
      }}
      onHoverEnd={() => { setIsHovered(false); setActiveImageIndex(0); }}
      onTouchStart={() => prefetchProduct(product.id, productHref)}
      whileHover={{ y: -6, scale: 1.012 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "flex flex-col rounded-[10px] md:rounded-[13px] overflow-hidden bg-[#ededef] dark:bg-card/70 group relative h-full",
        "shadow-[0_2px_12px_-2px_rgba(0,0,0,0.08)] hover:shadow-[0_24px_56px_-8px_rgba(0,0,0,0.18),0_8px_20px_-4px_rgba(0,0,0,0.09)]",
        "transition-shadow duration-450",
        className
      )}
    >
      {/* Product Media Container */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted/40">
        <Link href={productHref} className="block w-full h-full">
          <motion.div
            className="absolute inset-0"
            animate={{ scale: isHovered ? 1.065 : 1 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          >
            <Image
              src={activeImage}
              alt={product.name}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 76vw, (max-width: 1024px) 42vw, 25vw"
            />
          </motion.div>
        </Link>

        {/* Top-Left Badge */}
        {badge && (
          <motion.div
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35 }}
            className="absolute top-3 left-3 z-10"
          >
            <span className={cn(
              "px-3 py-1 rounded-full text-[10px] md:text-xs font-bold uppercase tracking-wider shadow-md select-none backdrop-blur-sm",
              isOutOfStock
                ? "bg-red-600/90 text-white"
                : badge === "New Drop" || badge === "Back in Stock"
                  ? "bg-primary/90 text-white"
                  : "bg-white/92 text-black"
            )}>
              {badge}
            </span>
          </motion.div>
        )}

        {/* Discount % badge */}
        {discountPct > 0 && !isOutOfStock && (
          <div className="absolute top-3 left-[calc(50%-1rem)] z-10 hidden">
            {/* hidden — available if needed */}
          </div>
        )}

        {/* Top-Right Wishlist */}
        <div className="absolute top-3 right-3 z-10">
          <WishlistButton
            product={{
              id: product.id,
              name: product.name,
              price: product.price,
              image: images[0]
            }}
          />
        </div>

        {/* Multi-image dot indicator */}
        {hasMultipleImages && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-full opacity-70 group-hover:opacity-100 transition-opacity duration-300">
            {images.map((_, idx) => (
              <button
                key={idx}
                onClick={(e) => switchProductImage(idx, e)}
                aria-label={`View image ${idx + 1}`}
                className={cn(
                  "rounded-full transition-all duration-250",
                  currentImgIndex === idx
                    ? "w-4 h-1.5 bg-white"
                    : "w-1.5 h-1.5 bg-white/50 hover:bg-white"
                )}
              />
            ))}
          </div>
        )}

        {/* Hover overlay: sizes + add to cart */}
        <AnimatePresence>
          {isHovered && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-x-3 bottom-10 z-20 hidden md:flex flex-col gap-2"
            >
              {/* Size selector */}
              {sizes && sizes.length > 0 && (
                <div className="flex items-center justify-between gap-2 bg-black/78 backdrop-blur-md p-1.5 rounded-xl border border-white/10 shadow-xl">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-black uppercase tracking-wider text-slate-300 pl-0.5">
                      SIZE:
                    </span>
                    {sizes.map((s) => (
                      <motion.button
                        key={s}
                        onClick={(e) => handleSelectSize(s, e)}
                        whileTap={{ scale: 0.88 }}
                        className={cn(
                          "text-[10px] font-bold w-6 h-6 rounded-lg transition-all duration-200",
                          selectedSize === s
                            ? "bg-white text-black shadow-sm font-black"
                            : "text-white/75 hover:bg-white/20"
                        )}
                      >
                        {s}
                      </motion.button>
                    ))}
                  </div>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsSizeChartOpen(true);
                    }}
                    className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                    title="View Size Chart"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Add to cart button */}
              <motion.button
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                whileTap={{ scale: 0.96 }}
                className={cn(
                  "w-full py-2.5 px-3 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-xl",
                  isOutOfStock
                    ? "bg-neutral-800 text-neutral-400 cursor-not-allowed"
                    : "bg-foreground text-background hover:bg-foreground/90"
                )}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                {isOutOfStock ? "Sold Out" : `Quick Add — ${selectedSize || "L"}`}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Product Metadata Footer */}
      <div className="p-3.5 md:p-4 flex flex-col gap-1 flex-1 justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-widest text-primary font-sans">
              {product.tagline || "Wear Your Legacy"}
            </span>
            <span className="text-[11px] text-muted-foreground uppercase tracking-wider font-medium truncate max-w-[120px]">
              {categoryName}
            </span>
          </div>

          <Link href={productHref} className="group-hover:opacity-80 transition-opacity">
            <h3 className="text-xs md:text-sm font-bold tracking-tight text-foreground uppercase truncate mt-0.5">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="flex items-center justify-between mt-2 pt-1 border-t border-border/20">
          <div className="flex items-center gap-2 font-mono">
            <span className="text-xs md:text-sm font-black text-foreground">
              ₹{product.price.toLocaleString("en-IN")}
            </span>
            {originalPrice && (
              <span className="text-[10px] text-muted-foreground line-through">
                ₹{originalPrice.toLocaleString("en-IN")}
              </span>
            )}
            {discountPct > 0 && (
              <span className="text-[9px] font-black text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/25 px-1.5 py-0.5 rounded-full">
                -{discountPct}%
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsSizeChartOpen(true);
              }}
              className="md:hidden text-[11px] font-bold text-primary flex items-center gap-0.5"
            >
              <Ruler className="w-3 h-3" />
            </button>
            {onSimilarClick && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onSimilarClick(product);
                }}
                className="text-[11px] font-bold text-muted-foreground hover:text-primary transition-colors flex items-center gap-0.5"
                title="Find similar styles"
              >
                <Sparkles className="w-3 h-3 text-primary" />
                <span className="hidden sm:inline">Similar</span>
              </button>
            )}
            {fitTag && (
              <div className="flex items-center gap-1 mt-1 text-xs font-medium text-primary hidden">
                <Sparkles className="w-2 h-2 text-primary" />
                <span>{fitTag}</span>
              </div>
            )}
            <Link
              href={productHref}
              className="text-[11px] font-bold text-foreground hover:text-primary flex items-center gap-0.5 transition-colors"
            >
              <Eye className="w-3 h-3" /> View
            </Link>
          </div>
        </div>
      </div>

      {/* Size Chart Modal */}
      <SizeChartModal isOpen={isSizeChartOpen} onClose={() => setIsSizeChartOpen(false)} />
    </motion.div>
  );
}
