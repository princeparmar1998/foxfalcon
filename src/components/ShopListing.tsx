"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  ChevronDown,
  Package,
  X,
  Plus,
  Minus,
  ShoppingBag,
  SlidersHorizontal,
  Grid2X2,
  LayoutGrid
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { ProductCard } from "@/components/ProductCard";
import { useCart } from "@/hooks/use-cart";
import { showToast } from "@/lib/toast";
import dynamic from "next/dynamic";

// Dynamic imports to save bundle size
const SimilarProductsDialog = dynamic(
  () => import("./SimilarProductsDialog").then((m) => m.SimilarProductsDialog),
  { ssr: false }
);

const SORT_OPTIONS = [
  { label: "Newest First", value: "newest" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
];

interface ShopListingProps {
  initialProducts: any[];
}

export function ShopListing({ initialProducts }: ShopListingProps) {
  const cart = useCart();

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [visibleCount, setVisibleCount] = useState(32);
  const [similarProduct, setSimilarProduct] = useState<any | null>(null);
  const [viewMode, setViewMode] = useState<"large" | "compact">("large");
  const [isLoading, setIsLoading] = useState(false);

  // Quick View State
  const [quickViewProduct, setQuickViewProduct] = useState<any | null>(null);
  const [qvSelectedSize, setQvSelectedSize] = useState("");
  const [qvSelectedColor, setQvSelectedColor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [qvImageIdx, setQvImageIdx] = useState(0);

  // Recently Viewed State
  const [recentlyViewed, setRecentlyViewed] = useState<any[]>([]);

  // Synchronize category query parameters if loaded initially
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const catParam = params.get("category");
      const searchParam = params.get("search");
      const sortParam = params.get("sort");
      if (catParam) {
        setSelectedCategory(catParam.charAt(0).toUpperCase() + catParam.slice(1));
      }
      if (searchParam) {
        setSearchQuery(searchParam);
      }
      if (sortParam && ["newest", "price_asc", "price_desc"].includes(sortParam)) {
        setSortBy(sortParam);
      }
      // Product data is already server-rendered from cache; avoid artificial delay
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (quickViewProduct) {
      setQvSelectedSize(quickViewProduct.sizes?.[0] || "");
      setQvSelectedColor(quickViewProduct.colors?.[0] || "");
      setQuantity(1);
      setQvImageIdx(0);
    }
  }, [quickViewProduct]);

  useEffect(() => {
    if (typeof window !== "undefined" && initialProducts.length > 0) {
      try {
        const stored = localStorage.getItem("recently_viewed");
        if (stored) {
          const ids: string[] = JSON.parse(stored);
          const matched = ids
            .map(id => initialProducts.find(p => p.id === id))
            .filter(Boolean)
            .filter(p => !p.name?.startsWith("[DELETED]"));
          setRecentlyViewed(matched);
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, [initialProducts]);

  // Reset pagination on filter or sort change
  useEffect(() => {
    setVisibleCount(32);
  }, [selectedCategory, searchQuery, sortBy]);

  // Dynamically extract categories from loaded products
  const dynamicCategories = [
    "All",
    ...Array.from(new Set(initialProducts.map(p => p.category?.name).filter(Boolean)))
  ];

  // Filter & sort
  const filteredProducts = initialProducts
    .filter((p) => {
      const matchCategory = selectedCategory === "All" ||
        p.category?.name?.toLowerCase() === selectedCategory.toLowerCase();

      const query = searchQuery.toLowerCase().trim();
      const matchSearch = !query ||
        p.name?.toLowerCase().includes(query) ||
        p.description?.toLowerCase().includes(query) ||
        p.category?.name?.toLowerCase().includes(query);

      // hide soft-deleted products
      const notDeleted = !p.name?.startsWith("[DELETED]");
      return matchCategory && matchSearch && notDeleted;
    })
    .sort((a, b) => {
      if (sortBy === "price_asc") return a.price - b.price;
      if (sortBy === "price_desc") return b.price - a.price;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <div className="w-full px-3 sm:px-4 md:px-5 lg:px-6 pt-[96px] sm:pt-[104px] md:pt-[112px] pb-24 bg-background text-foreground">

      {/* Top Header Row matching Home page design */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 md:gap-6 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-[0.25em] text-primary">
              Premium Quality
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground font-sans mt-0.5">
            All Collections
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isLoading ? "Loading..." : `${filteredProducts.length} curated premium streetwear pieces`}
          </p>
        </div>

        {/* Search, Sort & View Mode Controls */}
        <div className="flex flex-wrap items-center gap-2 md:gap-3 w-full md:w-auto">
          {/* View Mode Toggle (Large images vs Compact grid) */}
          <div className="flex items-center gap-1 bg-[#ededef] dark:bg-card p-1 rounded-full shadow-sm shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("large")}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all",
                viewMode === "large"
                  ? "bg-foreground text-background shadow-sm font-bold"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Large Image View"
            >
              <Grid2X2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Large</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("compact")}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all",
                viewMode === "compact"
                  ? "bg-foreground text-background shadow-sm font-bold"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Compact Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Grid</span>
            </button>
          </div>

          {/* Search Pill */}
          <div className="relative flex-1 md:w-60 min-w-[160px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              placeholder="Search drops..."
              className="pl-9 pr-4 h-9 md:h-10 text-xs rounded-full bg-[#ededef] dark:bg-card border-none focus-visible:ring-1 focus-visible:ring-primary/40 text-foreground placeholder:text-muted-foreground shadow-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Sort Dropdown Pill */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="h-9 md:h-10 px-4 rounded-full bg-[#ededef] hover:bg-[#e4e4e7] dark:bg-card dark:hover:bg-muted text-xs font-semibold text-foreground flex items-center gap-2 transition-all shadow-sm active:scale-95 shrink-0">
                <SlidersHorizontal className="w-3.5 h-3.5 text-muted-foreground" />
                <span>{SORT_OPTIONS.find(s => s.value === sortBy)?.label}</span>
                <ChevronDown className="w-3 h-3 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 bg-card border-border rounded-2xl shadow-xl p-1.5">
              {SORT_OPTIONS.map((opt) => (
                <DropdownMenuItem
                  key={opt.value}
                  onClick={() => setSortBy(opt.value)}
                  className={`font-semibold uppercase tracking-wider text-xs cursor-pointer py-2 px-3 rounded-xl ${sortBy === opt.value ? "text-primary font-bold bg-primary/10" : ""}`}
                >
                  {opt.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Category Horizontal Pill Strip (Matching Homepage Rounded Pills) */}
      <div
        className="flex overflow-x-auto pb-4 gap-2 mb-8 select-none no-scrollbar"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {dynamicCategories.map((cat: any) => {
          const isActive = selectedCategory.toLowerCase() === cat.toLowerCase();
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "px-5 py-2 rounded-full text-xs md:text-sm font-semibold transition-all duration-200 shadow-sm whitespace-nowrap active:scale-95",
                isActive
                  ? "bg-foreground text-background shadow-md font-bold scale-102"
                  : "bg-[#ededef] hover:bg-[#e4e4e7] dark:bg-card dark:hover:bg-muted text-foreground/80 hover:text-foreground"
              )}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Products Grid with the exact Latest Drop ProductCard */}
      {filteredProducts.length === 0 ? (
        <div className="py-28 text-center space-y-4">
          <Package className="w-16 h-16 text-muted-foreground mx-auto" />
          <p className="text-muted-foreground text-lg font-medium">No garments found matching your criteria.</p>
          <Button
            variant="link"
            onClick={() => { setSelectedCategory("All"); setSearchQuery(""); }}
            className="text-primary mt-2 font-bold"
          >
            Clear all filters
          </Button>
        </div>
      ) : (
        <div className="space-y-12">
          <div className={cn(
            "grid gap-2.5 sm:gap-3.5 md:gap-4 lg:gap-5",
            viewMode === "large"
              ? "grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4"
              : "grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-5"
          )}>
            <AnimatePresence mode="popLayout">
              {filteredProducts.slice(0, visibleCount).map((product) => (
                <motion.div
                  layout
                  key={product.id}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.25 }}
                  className="mx-[2.5%]"
                >
                  <ProductCard
                    product={{
                      id: product.id,
                      name: product.name,
                      price: product.price,
                      images: product.images,
                      category: product.category,
                      badge: product.inventory <= 0 ? "Sold Out" : null,
                      isFeatured: product.isFeatured,
                      sizes: product.sizes,
                      inventory: product.inventory,
                      createdAt: product.createdAt,
                    }}
                    onSimilarClick={(p) => setSimilarProduct(p)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Load More Button */}
          {visibleCount < filteredProducts.length && (
            <div className="flex justify-center mt-12">
              <button
                onClick={() => setVisibleCount((prev) => prev + 32)}
                className="px-8 py-3 rounded-full bg-[#ededef] hover:bg-[#e4e4e7] dark:bg-card dark:hover:bg-muted text-xs font-bold uppercase tracking-wider text-foreground transition-all duration-300 shadow-sm active:scale-95"
              >
                Load More Products ({filteredProducts.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Similar Products Overlay Dialog - Dynamically Loaded */}
      {similarProduct && (
        <SimilarProductsDialog
          isOpen={!!similarProduct}
          onClose={() => setSimilarProduct(null)}
          similarProduct={similarProduct}
          products={initialProducts}
        />
      )}

      {/* Quick View Modal */}
      <Dialog open={!!quickViewProduct} onOpenChange={(open) => !open && setQuickViewProduct(null)}>
        <DialogContent className="sm:max-w-[700px] bg-background border-border text-foreground rounded-3xl p-6">
          <DialogHeader className="pb-3 border-b border-border/40">
            <DialogTitle className="text-xl font-black uppercase tracking-tighter">
              Quick View
            </DialogTitle>
          </DialogHeader>

          {quickViewProduct && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
              {/* Product Gallery */}
              <div className="space-y-4">
                <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-muted border border-border">
                  <Image
                    src={quickViewProduct.images?.[qvImageIdx] || "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=800&auto=format&fit=crop"}
                    alt={quickViewProduct.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 350px"
                    className="object-cover"
                  />
                </div>
                {quickViewProduct.images && quickViewProduct.images.length > 1 && (
                  <div className="grid grid-cols-4 gap-2">
                    {quickViewProduct.images.map((img: string, idx: number) => (
                      <button
                        key={idx}
                        onClick={() => setQvImageIdx(idx)}
                        className={cn(
                          "relative aspect-square rounded-xl overflow-hidden border-2 transition-all",
                          qvImageIdx === idx ? "border-primary" : "border-transparent opacity-60 hover:opacity-100"
                        )}
                      >
                        <Image src={img} alt="" fill sizes="80px" className="object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Product details */}
              <div className="flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-widest text-primary font-sans block">
                      Wear Your Legacy
                    </span>
                    <h2 className="text-2xl font-black uppercase tracking-tighter leading-none">{quickViewProduct.name}</h2>
                    <p className="text-xl font-black text-foreground font-mono mt-1">₹{quickViewProduct.price.toLocaleString("en-IN")}</p>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-4">
                    {quickViewProduct.description}
                  </p>

                  <div className="border-t border-border/40 pt-4 space-y-4">
                    {/* Sizes Selection */}
                    {quickViewProduct.sizes && quickViewProduct.sizes.length > 0 && (
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Select Size</label>
                        <div className="flex flex-wrap gap-2">
                          {quickViewProduct.sizes.map((size: string) => (
                            <button
                              key={size}
                              onClick={() => setQvSelectedSize(size)}
                              className={cn(
                                "w-9 h-9 rounded-xl border-2 flex items-center justify-center font-black text-[10px] transition-all active-scale",
                                qvSelectedSize === size
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-border text-muted-foreground hover:border-primary/50"
                              )}
                            >
                              {size}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Colors Selection */}
                    {quickViewProduct.colors && quickViewProduct.colors.length > 0 && (
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block">
                          Select Color: <span className="text-primary font-bold lowercase">{qvSelectedColor}</span>
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {quickViewProduct.colors.map((color: string) => (
                            <button
                              key={color}
                              onClick={() => setQvSelectedColor(color)}
                              className={cn(
                                "w-7 h-7 rounded-full border-2 transition-all active-scale flex items-center justify-center relative shadow-sm hover:scale-105",
                                qvSelectedColor === color ? "border-primary scale-110" : "border-border/60"
                              )}
                              title={color}
                            >
                              <span
                                className="w-5.5 h-5.5 rounded-full border border-black/10"
                                style={{ backgroundColor: color.toLowerCase() }}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Quantity & CTAs */}
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center border border-border rounded-xl h-11 bg-muted/20 shrink-0">
                      <button
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="px-3 hover:text-primary transition-colors active-scale"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center font-bold text-xs font-mono">{quantity}</span>
                      <button
                        onClick={() => setQuantity(quantity + 1)}
                        className="px-3 hover:text-primary transition-colors active-scale"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    {(() => {
                      const qvCartItemId = `${quickViewProduct.id}-${qvSelectedSize || "nosize"}-${qvSelectedColor || "nocolor"}`;
                      const inCart = cart.items.some((item) => item.id === qvCartItemId);

                      return (
                        <Button
                          onClick={() => {
                            if (inCart) {
                              cart.removeItem(qvCartItemId);
                              showToast.success("Removed from bag");
                            } else {
                              cart.addItem({
                                id: qvCartItemId,
                                productId: quickViewProduct.id,
                                name: quickViewProduct.name,
                                price: quickViewProduct.price,
                                image: quickViewProduct.images?.[0] || "",
                                quantity: quantity,
                                size: qvSelectedSize || undefined,
                                color: qvSelectedColor || undefined,
                              });
                              showToast.success("Added to bag!");
                            }
                          }}
                          className="flex-1 h-11 text-xs font-black uppercase tracking-wider rounded-xl active-scale bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                          <ShoppingBag className="w-4 h-4 mr-2" />
                          {inCart ? "Remove From Bag" : "Add To Bag"}
                        </Button>
                      );
                    })()}
                  </div>

                  <Button
                    onClick={() => {
                      const qvCartItemId = `${quickViewProduct.id}-${qvSelectedSize || "nosize"}-${qvSelectedColor || "nocolor"}`;
                      const inCart = cart.items.some((item) => item.id === qvCartItemId);
                      if (!inCart) {
                        cart.addItem({
                          id: qvCartItemId,
                          productId: quickViewProduct.id,
                          name: quickViewProduct.name,
                          price: quickViewProduct.price,
                          image: quickViewProduct.images?.[0] || "",
                          quantity: quantity,
                          size: qvSelectedSize || undefined,
                          color: qvSelectedColor || undefined,
                        });
                      }
                      window.location.href = "/checkout";
                    }}
                    className="w-full h-11 text-xs font-black uppercase tracking-wider rounded-xl active-scale bg-black text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/90 border border-black/10 dark:border-white/10"
                  >
                    Buy Now
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Recently Viewed Products Section */}
      {recentlyViewed.length > 0 && (
        <div className="mt-24 border-t border-border/40 pt-16">
          <div className="flex flex-col mb-8">
            <span className="text-primary text-[10px] font-black uppercase tracking-[0.2em] mb-1 font-sans">
              Based on your browsing
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Recently Viewed
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5 md:gap-4">
            {recentlyViewed.slice(0, 4).map((item) => (
              <ProductCard
                key={item.id}
                product={{
                  id: item.id,
                  name: item.name,
                  price: item.price,
                  images: item.images,
                  category: item.category,
                  sizes: item.sizes,
                  inventory: item.inventory,
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
