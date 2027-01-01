import type { Metadata } from "next";
import "./globals.css";
import { Archivo, Cormorant_Garamond, Montserrat } from "next/font/google";
import { cn } from "@/lib/utils";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-archivo",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-montserrat",
  display: "swap",
});

import { Providers } from "@/components/providers";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { OfflineOverlay } from "@/components/OfflineOverlay";
import { CartDrawer } from "@/components/CartDrawer";

export const metadata: Metadata = {
  title: "Knightos | Men's Luxury Streetwear & Fashion",
  description: "Discover premium men's luxury streetwear with Knightos. Heavyweight hoodies, oversized graphic tees, dropped-shoulder silhouettes, and custom blanks. Wear Your Legacy.",
  keywords: [
    "Knightos",
    "Knightos clothing",
    "Knightos streetwear",
    "Knightos store",
    "Knightos brand",
    "Knightos India",
    "Knightos custom tees",
    "custom streetwear",
    "oversized graphic tees",
    "luxury streetwear",
    "heavyweight blanks",
    "design your own T-shirt",
    "Creator Lab",
    "Prince Parmar Knightos",
    "knightos",
    "knightos.com",
    "streetwear brand India",
    "cafe racer clothing",
    "premium street fashion"
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("font-sans", archivo.variable, cormorant.variable, montserrat.variable)} suppressHydrationWarning>
      <body
        className="antialiased min-h-screen flex flex-col font-sans"
      >
        <Providers>
          <div className="fixed top-0 left-0 right-0 z-[60] h-[28px] flex items-center bg-primary text-primary-foreground px-3 md:px-5 lg:px-6 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-[shimmer_2.8s_linear_infinite] pointer-events-none" />
            <div className="max-w-7xl mx-auto w-full flex items-center justify-center gap-2 sm:gap-3 text-center relative">
              <span className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.12em] sm:tracking-[0.15em] whitespace-nowrap">
                FREE SHIPPING ON ORDERS ABOVE ₹999
              </span>
              <span className="hidden sm:inline text-primary-foreground/50">|</span>
              <span className="hidden sm:inline text-[9px] md:text-[10px] font-semibold uppercase tracking-wider">
                COD Available
              </span>
              <span className="hidden sm:inline text-primary-foreground/50">|</span>
              <span className="hidden sm:inline text-[9px] md:text-[10px] font-semibold uppercase tracking-wider">
                Easy Returns
              </span>
            </div>
          </div>
          <Navbar />
          <main className="flex-grow min-h-[80vh]">
            {children}
          </main>
          <Footer />
          <WhatsAppFloat />
          <CartDrawer />
          <OfflineOverlay />
        </Providers>
      </body>
    </html>
  );
}
