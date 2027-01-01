"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, Trash2, Minus, Plus, ArrowRight, Truck } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCart } from "@/hooks/use-cart";
import { cn } from "@/lib/utils";

const FREE_SHIPPING_THRESHOLD = 999;

export function CartDrawer() {
  const { items, isOpen, closeCart, removeItem, updateQuantity, clearCart } = useCart();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const totalCount = items.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 99;
  const total = subtotal + shipping;
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) closeCart();
      }}
    >
      <SheetContent
        side="right"
        className="w-full sm:max-w-[420px] p-0 gap-0 bg-background text-foreground border-l border-border/70 flex flex-col z-[100]"
      >
        {/* Minimal Header */}
        <SheetHeader className="px-5 py-4 border-b border-border/60 shrink-0">
          <SheetTitle className="flex items-center gap-2 text-base font-bold tracking-tight text-foreground">
            <ShoppingBag className="w-4.5 h-4.5 text-primary" />
            <span>Your Cart</span>
            {totalCount > 0 && (
              <span className="ml-1 text-[11px] font-bold bg-foreground/10 text-foreground px-2 py-0.5 rounded-full tabular-nums">
                {totalCount}
              </span>
            )}
          </SheetTitle>
        </SheetHeader>

        {/* Free Shipping Progress Strip */}
        {items.length > 0 && (
          <div className="px-5 py-3 bg-[#F0ECE3]/70 dark:bg-card/60 border-b border-border/50 space-y-2 shrink-0">
            <div className="flex items-center gap-2 text-[11px] font-medium">
              <Truck
                className={cn(
                  "w-3.5 h-3.5 shrink-0",
                  remainingForFree === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-primary"
                )}
              />
              {remainingForFree === 0 ? (
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                  Free shipping unlocked!
                </span>
              ) : (
                <span className="text-foreground/80">
                  Add <strong className="text-foreground tabular-nums">₹{remainingForFree.toLocaleString("en-IN")}</strong> more for free shipping
                </span>
              )}
            </div>
            <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  remainingForFree === 0 ? "bg-emerald-500" : "bg-primary"
                )}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items Scroll Area */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16 space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#F0ECE3] dark:bg-card flex items-center justify-center">
                <ShoppingBag className="w-7 h-7 text-muted-foreground" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-bold text-foreground">Your cart is empty</p>
                <p className="text-xs text-muted-foreground max-w-[240px]">
                  Explore our latest drops and add your favorite silhouettes.
                </p>
              </div>
              <Link
                href="/shop"
                onClick={closeCart}
                className="inline-flex items-center justify-center rounded-lg bg-[#111114] hover:bg-[#27272E] dark:bg-white dark:text-[#111114] text-white text-xs font-semibold px-6 h-10 mt-1 transition-colors"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-border/50">
              {items.map((item) => {
                const productHref = item.productId ? `/shop/${item.productId}` : "/shop";
                return (
                  <li key={item.id} className="py-4 first:pt-0 last:pb-0 flex gap-3.5">
                    {/* Thumbnail on warm sanded oatmeal backdrop */}
                    <Link
                      href={productHref}
                      onClick={closeCart}
                      className="relative w-20 h-24 shrink-0 rounded-xl overflow-hidden bg-[#F0ECE3] dark:bg-[#171E29] border border-border/50"
                    >
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="80px"
                        className="object-contain p-1.5"
                      />
                    </Link>

                    {/* Details */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={productHref}
                            onClick={closeCart}
                            className="text-sm font-semibold text-foreground hover:text-primary transition-colors line-clamp-1"
                          >
                            {item.name}
                          </Link>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-muted-foreground mt-0.5">
                            {item.size && <span>Size: {item.size}</span>}
                            {item.color && <span className="capitalize">{item.color}</span>}
                          </div>
                        </div>
                        <p className="text-sm font-semibold text-foreground tabular-nums shrink-0">
                          ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                        </p>
                      </div>

                      {/* Stepper + Remove */}
                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center border border-border rounded-lg h-8 bg-background">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                            aria-label="Decrease quantity"
                            className="px-2.5 h-full text-foreground/70 hover:text-foreground transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="px-2.5 h-full text-foreground/70 hover:text-foreground transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Sticky Minimal Summary Footer */}
        {items.length > 0 && (
          <div className="px-5 py-4 border-t border-border/70 bg-background shrink-0 space-y-3.5">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span className="font-medium text-foreground tabular-nums">
                  ₹{subtotal.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Shipping</span>
                <span
                  className={cn(
                    "font-medium tabular-nums",
                    shipping === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-foreground"
                  )}
                >
                  {shipping === 0 ? "FREE" : `₹${shipping}`}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-border/50 text-sm font-bold text-foreground">
                <span>Total</span>
                <span className="tabular-nums">₹{total.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <Link
              href="/checkout"
              onClick={closeCart}
              className="w-full h-11 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold uppercase tracking-[0.12em] flex items-center justify-center gap-2 transition-colors"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-0.5">
              <button
                type="button"
                onClick={closeCart}
                className="hover:text-foreground transition-colors"
              >
                Continue shopping
              </button>
              <button
                type="button"
                onClick={clearCart}
                className="hover:text-destructive transition-colors"
              >
                Clear cart
              </button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
