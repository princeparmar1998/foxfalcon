"use client";

import { Bookmark } from "lucide-react";
import { useWishlist } from "@/hooks/use-wishlist";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

interface WishlistButtonProps {
  product: {
    id: string;
    name: string;
    price: number;
    image: string;
  };
  className?: string;
}

export function WishlistButton({ product, className }: WishlistButtonProps) {
  const wishlist = useWishlist();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isWishlisted = mounted ? wishlist.isInWishlist(product.id) : false;

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    wishlist.toggleItem({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image
    });
  };

  return (
    <button
      onClick={handleToggle}
      aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
      className={cn(
        "p-2 rounded-full transition-all duration-300 active:scale-90",
        isWishlisted
          ? "bg-foreground text-background shadow-md"
          : "bg-black/20 hover:bg-black/40 text-white backdrop-blur-sm",
        className
      )}
    >
      <Bookmark
        className={cn(
          "w-4 h-4 transition-transform",
          isWishlisted ? "fill-current scale-105" : ""
        )}
        strokeWidth={2}
      />
    </button>
  );
}
