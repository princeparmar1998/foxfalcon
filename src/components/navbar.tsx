"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bookmark,
  ShoppingBag,
  MapPin,
  Search,
  User,
  X,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSession, signOut } from "next-auth/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCart } from "@/hooks/use-cart";
import { useWishlist } from "@/hooks/use-wishlist";
import { ThemeToggle } from "@/components/ThemeToggle";

const Navbar = () => {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const cart = useCart();
  const wishlist = useWishlist();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const cartCount = mounted ? cart.items.reduce((total, item) => total + item.quantity, 0) : 0;
  const wishlistCount = mounted ? wishlist.items.length : 0;

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 15);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setIsSearchOpen(false);
      window.location.href = `/shop?search=${encodeURIComponent(searchQuery.trim())}`;
    }
  };

  const navLinks = [
    { href: "/shop?sort=newest", label: "New Drops" },
    { href: "/collections", label: "Collections" },
    { href: "/custom-design", label: "Custom" },
  ];

  return (
    <header className="fixed top-[38px] left-0 right-0 z-[55] transition-all duration-300">
      {/* Top ambient glow strip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-14 bg-[radial-gradient(ellipse_60%_80px_at_50%_0%,rgba(56,189,248,0.4),rgba(99,102,241,0.18),transparent_75%)]"
      />

      {/* Main Navbar */}
      <motion.nav
        initial={false}
        animate={{
          backgroundColor: isScrolled ? "hsl(var(--background) / 0.88)" : "transparent",
          backdropFilter: isScrolled ? "blur(16px)" : "blur(0px)",
          borderColor: isScrolled ? "hsl(var(--border) / 0.3)" : "transparent",
          boxShadow: isScrolled ? "0 4px 32px -8px rgba(0,0,0,0.12)" : "none"
        }}
        transition={{ duration: 0.4 }}
        className="w-full px-3 md:px-5 lg:px-6 py-3.5 transition-all duration-400 border-b"
      >
        <div className="w-full flex items-center justify-between gap-4">

          {/* Left: Nav links */}
          <div className="flex items-center gap-6 md:gap-8 flex-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "text-[11px] md:text-xs font-semibold tracking-[0.15em] uppercase transition-colors hidden sm:block",
                  pathname === link.href
                    ? "text-foreground"
                    : "text-foreground/60 hover:text-foreground"
                )}
                aria-current={pathname === link.href ? "page" : undefined}
              >
                {link.label}
              </Link>
            ))}

            {/* Mobile hamburger */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="sm:hidden p-1.5 text-foreground hover:opacity-70 transition-opacity"
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <div className="flex flex-col gap-[5px] w-5 justify-center">
                  <motion.span
                    animate={{ width: isMobileMenuOpen ? "20px" : "20px" }}
                    className="h-[1.5px] bg-foreground block rounded-full"
                  />
                  <span className="w-3.5 h-[1.5px] bg-foreground block rounded-full" />
                </div>
              )}
            </button>
          </div>

          {/* Center: Wordmark logo */}
          <div className="flex items-center justify-center shrink-0">
            <Link id="main-nav-logo" href="/" className="group flex flex-col items-center select-none">
              <motion.span
                whileHover={{ scale: 1.02 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="font-montserrat font-black tracking-[0.2em] md:tracking-[0.24em] text-xl md:text-2xl lg:text-3xl uppercase text-foreground leading-none block"
              >
                KNIGHTOS
              </motion.span>
            </Link>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-3 md:gap-4 flex-1 justify-end">

            <a
              href="tel:+919958958313"
              className="hidden lg:flex items-center gap-2 text-[11px] font-semibold text-foreground/80 hover:text-foreground transition-colors"
            >
              <span className="hidden xl:inline">+91 9958958313</span>
              <span className="xl:hidden">Call</span>
            </a>

            {/* Knightos emblem badge */}
            <Link
              href="/custom-design"
              className="hidden lg:flex items-center justify-center w-8 h-8 rounded-full bg-foreground text-background hover:scale-108 active:scale-95 transition-all shadow-md hover:shadow-lg"
              title="Knightos Creator Lab"
            >
              <Image
                src="/logo-icon.png?v=11"
                alt="Knightos Emblem"
                width={20}
                height={20}
                className="invert dark:invert-0 object-contain"
              />
            </Link>

            {/* Store locator */}
            <Link
              href="/stores"
              className="hidden md:flex p-2 text-foreground/75 hover:text-foreground transition-colors hover:scale-110 active:scale-95"
              title="Store Locator"
            >
              <MapPin className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </Link>

            {/* Search */}
            <button
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              className="p-2 text-foreground/75 hover:text-foreground transition-colors hover:scale-110 active:scale-95"
              aria-label="Search"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
            </button>

            {/* Account */}
            {session ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="p-2 text-foreground/75 hover:text-foreground transition-colors focus:outline-none hover:scale-110 active:scale-95" aria-label="User Account">
                    <User className="w-[18px] h-[18px]" strokeWidth={1.75} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 bg-card/95 backdrop-blur-xl border border-border rounded-2xl p-2 shadow-2xl text-card-foreground">
                  <div className="px-3 py-2 text-xs font-semibold text-muted-foreground truncate border-b border-border/50">
                    {session.user?.name || session.user?.email}
                  </div>
                  <DropdownMenuItem asChild className="rounded-lg cursor-pointer my-1 text-xs font-medium">
                    <Link href="/profile">My Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="rounded-lg cursor-pointer my-1 text-xs font-medium">
                    <Link href="/orders">My Orders</Link>
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem asChild className="rounded-lg cursor-pointer my-1 text-xs font-medium text-primary">
                      <Link href="/admin">Admin Dashboard</Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onClick={() => signOut({ callbackUrl: "/" })}
                    className="rounded-lg cursor-pointer my-1 text-xs font-medium text-destructive focus:text-destructive"
                  >
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link href="/login" className="p-2 text-foreground/75 hover:text-foreground transition-colors hover:scale-110 active:scale-95" title="Sign In">
                <User className="w-[18px] h-[18px]" strokeWidth={1.75} />
              </Link>
            )}

            {/* Wishlist */}
            <Link href="/wishlist" className="relative p-2 text-foreground/75 hover:text-foreground transition-colors hover:scale-110 active:scale-95" title="Wishlist">
              <Bookmark className="w-[18px] h-[18px]" strokeWidth={1.75} />
              <AnimatePresence>
                {wishlistCount > 0 && (
                  <motion.span
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    className="absolute top-1 right-1 w-3.5 h-3.5 bg-foreground text-background text-[8px] font-black rounded-full flex items-center justify-center"
                  >
                    {wishlistCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>

            {/* Cart */}
            <Link href="/cart" className="relative p-2 text-foreground/75 hover:text-foreground transition-colors hover:scale-110 active:scale-95" title="Cart">
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.75} />
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    className="absolute top-1 right-1 w-3.5 h-3.5 bg-foreground text-background text-[8px] font-black rounded-full flex items-center justify-center"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>

            {/* Desktop hamburger */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="hidden sm:flex flex-col gap-[5px] p-2 justify-center hover:opacity-70 transition-opacity"
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            >
              <span className="w-5 h-[1.5px] bg-foreground block rounded-full" />
              <span className="w-3.5 h-[1.5px] bg-foreground block rounded-full self-end" />
            </button>
          </div>
        </div>

        {/* Search drawer */}
        <AnimatePresence>
          {isSearchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden border-t border-border/40 mt-3 pt-3"
            >
              <form onSubmit={handleSearchSubmit} className="max-w-2xl mx-auto flex items-center gap-3">
                <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                <input
                  type="text"
                  placeholder="Search products, collections, hoodies..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                  className="w-full bg-transparent text-sm focus:outline-none placeholder:text-muted-foreground py-1 font-sans"
                />
                <button type="button" onClick={() => setIsSearchOpen(false)} className="text-xs text-muted-foreground hover:text-foreground shrink-0">
                  ESC
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>

      {/* Full-width slide-down menu drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12, clipPath: "inset(0 0 100% 0)" }}
            animate={{ opacity: 1, y: 0, clipPath: "inset(0 0 0% 0)" }}
            exit={{ opacity: 0, y: -8, clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
            className="w-full bg-background/97 backdrop-blur-2xl border-b border-border shadow-2xl overflow-hidden"
          >
            <div className="max-w-5xl mx-auto px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">

              {/* Catalog links */}
              <div className="space-y-4">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                  Catalog
                </span>
                <ul className="space-y-3">
                  {[
                    { href: "/shop?sort=newest", label: "New in" },
                    { href: "/collections", label: "Collections" },
                    { href: "/shop?category=hoodies", label: "Heavyweight Hoodies" },
                    { href: "/shop?category=t-shirts", label: "Oversized Tees" },
                    { href: "/shop?category=jackets", label: "Outerwear & Jackets" },
                  ].map((link, i) => (
                    <motion.li
                      key={link.href}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: 0.05 + i * 0.05 }}
                    >
                      <Link
                        href={link.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="text-lg md:text-xl font-medium tracking-tight hover:text-primary transition-colors block"
                      >
                        {link.label}
                      </Link>
                    </motion.li>
                  ))}
                  <motion.li
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: 0.35 }}
                  >
                    <Link
                      href="/custom-design"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="text-lg md:text-xl font-medium tracking-tight hover:text-primary transition-colors flex items-center gap-2"
                    >
                      Creator Lab
                      <span className="text-[9px] bg-primary text-primary-foreground px-2 py-0.5 rounded-full font-bold">CUSTOM</span>
                    </Link>
                  </motion.li>
                </ul>
              </div>

              {/* Experience */}
              <div className="space-y-4">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                  Experience
                </span>
                <ul className="space-y-2.5 text-sm text-foreground/75 font-medium">
                  {[
                    { href: "/stores", label: "Flagship Walk-in Stores", icon: <ExternalLink className="w-3.5 h-3.5 opacity-50" /> },
                    { href: "/track-order", label: "Track Your Order" },
                    { href: "/contact", label: "Contact & Client Care" },
                    { href: "/privacy", label: "Shipping & Return Policy" },
                  ].map((link, i) => (
                    <motion.li
                      key={link.href}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: 0.1 + i * 0.05 }}
                    >
                      <Link
                        href={link.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="hover:text-primary transition-colors flex items-center justify-between"
                      >
                        {link.label}
                        {link.icon}
                      </Link>
                    </motion.li>
                  ))}
                  <motion.li
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: 0.3 }}
                  >
                    <a href="tel:+919958958313" onClick={() => setIsMobileMenuOpen(false)} className="hover:text-primary transition-colors">
                      Call: +91 9958958313
                    </a>
                  </motion.li>
                </ul>
              </div>

              {/* Account */}
              <div className="space-y-4 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                    Knightos Club
                  </span>
                  <div className="mt-3 space-y-2">
                    {session ? (
                      <>
                        <p className="text-xs text-muted-foreground">Signed in as <span className="font-bold text-foreground">{session.user?.name || session.user?.email}</span></p>
                        <div className="flex gap-2 pt-2">
                          <Button asChild size="sm" variant="outline" className="rounded-full text-xs">
                            <Link href="/profile" onClick={() => setIsMobileMenuOpen(false)}>Profile</Link>
                          </Button>
                          {isAdmin && (
                            <Button asChild size="sm" className="rounded-full text-xs bg-primary">
                              <Link href="/admin" onClick={() => setIsMobileMenuOpen(false)}>Admin</Link>
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" className="rounded-full text-xs text-destructive"
                            onClick={() => { setIsMobileMenuOpen(false); signOut({ callbackUrl: "/" }); }}>
                            Sign out
                          </Button>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center gap-3 pt-1">
                        <Button asChild size="sm" className="rounded-full bg-foreground text-background hover:bg-foreground/90 text-xs px-5">
                          <Link href="/login" onClick={() => setIsMobileMenuOpen(false)}>Sign in</Link>
                        </Button>
                        <Button asChild size="sm" variant="outline" className="rounded-full text-xs px-5">
                          <Link href="/register" onClick={() => setIsMobileMenuOpen(false)}>Create Account</Link>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-6 border-t border-border/40 flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Switch Appearance</span>
                  <ThemeToggle />
                </div>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
