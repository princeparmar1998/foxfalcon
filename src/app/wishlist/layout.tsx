import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your Favorites | Knightos",
  description: "View and manage your favorite premium heavyweight streetwear and custom graphic tees.",
};

export default function WishlistLayout({ children }: { children: React.ReactNode }) {
  return children;
}
