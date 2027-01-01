"use client";

import { Heart } from "lucide-react";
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
      aria-label={isWishlisted ? "Remove from favorites" : "Add to favorites"}
      title={isWishlisted ? "Remove from favorites" : "Save to favorites"}
      className={cn(
        "p-2 rounded-full transition-all duration-300 active:scale-90",
        isWishlisted
          ? "bg-white text-red-500 shadow-md dark:bg-[#1A1A20]"
          : "bg-black/25 hover:bg-black/45 text-white backdrop-blur-sm",
        className
      )}
    >
      <Heart
        className={cn(
          "w-4 h-4 transition-transform",
          isWishlisted ? "fill-red-500 scale-105" : ""
        )}
        strokeWidth={2}
      />
    </button>
  );
}
