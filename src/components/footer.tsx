"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { motion } from "framer-motion";
import { DeveloperModal } from "./modal-developer";
import { ArrowUpRight, MessageCircle, Phone, ExternalLink } from "lucide-react";

const Footer = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <footer className="w-full bg-[#f4f4f4] dark:bg-[#0c1017] text-foreground border-t border-border/40 mt-16 md:mt-24 pt-16 pb-8 transition-colors duration-300">
      <div className="w-full px-4 md:px-6 lg:px-8">

        {/* Brand ticker / marquee strip */}
        <div className="overflow-hidden mb-12 md:mb-16 border-y border-border/30 py-3">
          <div className="animate-marquee flex items-center gap-12 whitespace-nowrap w-max">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="flex items-center gap-8 text-[11px] font-black uppercase tracking-[0.25em] text-foreground/25">
                <span>Knightos</span>
                <span className="text-primary">✦</span>
                <span>Wear Your Legacy</span>
                <span className="text-primary">✦</span>
                <span>Premium Streetwear</span>
                <span className="text-primary">✦</span>
                <span>Made in India</span>
                <span className="text-primary">✦</span>
              </span>
            ))}
          </div>
        </div>

        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 pb-16 border-b border-border/40 items-start">

          {/* Connect */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="text-sm md:text-base font-bold text-foreground tracking-tight">
              Connect with us
            </h4>
            <ul className="space-y-2.5 text-xs md:text-sm text-muted-foreground font-medium">
              <li>
                <a href="tel:+919958958313" className="hover:text-foreground transition-colors flex items-center gap-1">
                  Call <span className="text-[11px] opacity-60">(+91 9958958313)</span>
                </a>
              </li>
              <li>
                <a href="https://wa.me/919958958313" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors flex items-center gap-1.5 group/link">
                  <MessageCircle className="w-3.5 h-3.5 text-green-500 group-hover/link:scale-110 transition-transform" />
                  WhatsApp
                </a>
              </li>
              <li>
                <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors flex items-center gap-1.5 group/link">
                  <ExternalLink className="w-3.5 h-3.5 text-pink-500 group-hover/link:scale-110 transition-transform" />
                  Instagram
                </a>
              </li>
              <li>
                <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors flex items-center gap-1.5 group/link">
                  <ExternalLink className="w-3.5 h-3.5 text-red-500 group-hover/link:scale-110 transition-transform" />
                  YouTube
                </a>
              </li>
              <li>
                <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors flex items-center gap-1.5 group/link">
                  <ExternalLink className="w-3.5 h-3.5 text-blue-500 group-hover/link:scale-110 transition-transform" />
                  LinkedIn
                </a>
              </li>
            </ul>
          </div>

          {/* Order Support */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="text-sm md:text-base font-bold text-foreground tracking-tight">
              Order Support
            </h4>
            <ul className="space-y-2.5 text-xs md:text-sm text-muted-foreground font-medium">
              {[
                { href: "/contact", label: "Make a return/Exchange" },
                { href: "/privacy", label: "Refund/Exchange policy" },
                { href: "/track-order", label: "Track your order" },
                { href: "/privacy", label: "Shipping policy" },
                { href: "/terms", label: "International Order policy" },
                { href: "/contact", label: "FAQ's" },
                { href: "/terms", label: "Terms" },
              ].map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="hover:text-foreground transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* We are KNIGHTOS */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="text-sm md:text-base font-bold text-foreground tracking-tight">
              We are KNIGHTOS
            </h4>
            <ul className="space-y-2.5 text-xs md:text-sm text-muted-foreground font-medium">
              <li><Link href="/about" className="hover:text-foreground transition-colors">Our story</Link></li>
              <li>
                <Link href="/stores" className="hover:text-foreground transition-colors flex items-center gap-1">
                  Walk-in Stores <ArrowUpRight className="w-3.5 h-3.5 opacity-55" />
                </Link>
              </li>
              <li><Link href="/collections" className="hover:text-foreground transition-colors">Collaborations</Link></li>
              <li><Link href="/contact" className="hover:text-foreground transition-colors">Careers</Link></li>
              <li><Link href="/contact" className="hover:text-foreground transition-colors">Media & Press</Link></li>
              <li><Link href="/shop" className="hover:text-foreground transition-colors">Blogs & Editorial</Link></li>
            </ul>
          </div>

          {/* Brand visual */}
          <div className="lg:col-span-4 flex flex-col items-center lg:items-end justify-center relative">
            <div className="flex items-center gap-6">
              <div className="select-none text-right hidden sm:block">
                <span className="font-serif italic font-light text-4xl lg:text-5xl text-foreground/18 dark:text-foreground/22 tracking-tight">
                  Knightos
                </span>
                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-muted-foreground mt-1">
                  Men&apos;s Luxury Streetwear
                </p>
              </div>

              <motion.div
                whileHover={{ scale: 1.04, rotate: 1 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-36 h-36 lg:w-44 lg:h-44 rounded-2xl overflow-hidden bg-white/40 dark:bg-card/40 border border-border/40 shadow-lg"
              >
                <Image
                  src="/bluorng/shopping_bag.jpg"
                  alt="Knightos Luxury Paper Shopping Bag"
                  fill
                  className="object-contain p-2"
                  sizes="(max-width: 768px) 140px, 180px"
                />
              </motion.div>
            </div>
          </div>

        </div>

        {/* Bottom bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p className="tracking-wide">
            &copy; {new Date().getFullYear()} KNIGHTOS RETAIL PRIVATE LIMITED, ALL RIGHTS RESERVED
          </p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">Terms of Use</Link>
            <button
              onClick={() => setIsModalOpen(true)}
              className="text-[11px] hover:text-foreground transition-colors cursor-pointer opacity-60 hover:opacity-100"
            >
              Developer Info
            </button>
          </div>
        </div>

      </div>

      <DeveloperModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </footer>
  );
};

export default Footer;
