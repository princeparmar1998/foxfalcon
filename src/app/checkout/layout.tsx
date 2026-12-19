import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Secure Checkout | Knightos",
  description: "Complete your order securely at Knightos. Select shipping options, apply members discounts, and finalize your purchase.",
};

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
