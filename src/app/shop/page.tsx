import { getCachedProducts } from "@/lib/queries";
import { getEffectiveProductStocks } from "@/lib/stock";
import { ShopListing } from "@/components/ShopListing";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shop All Collections | Knightos",
  description: "Explore the Knightos premium heavyweight streetwear catalog. Browse our collection of oversized graphic tees, utility cargo pants, rider jackets, and custom blanks.",
  keywords: [
    "Knightos shop",
    "Knightos catalog",
    "buy Knightos online",
    "oversized streetwear tees",
    "utility cargo pants",
    "rider clothing jackets",
    "heavyweight hoodies",
    "streetwear shop India",
    "premium cotton blanks",
    "knightos clothing",
    "knightos streetwear",
    "knightos hoodie",
    "knightos t-shirt",
    "knightos jacket",
    "knightos pants",
    "knightos shorts",
    "knightos bag",
    "knightos accessories",
    "knightos hoodie",
    "knightos t-shirt",
    "knightos jacket",
    "knightos pants",
    "knightos shorts",
    "knightos bag",
    "knightos accessories",
    "knightos hoodie",
    "knightos t-shirt",
    "knightos jacket",
    "knightos pants",
    "knightos shorts",
    "knightos bag",
    "knightos accessories",
  ],
  openGraph: {
    title: "Shop All Collections | Knightos",
    description: "Explore the Knightos premium heavyweight streetwear catalog.",
    images: [
      {
        url: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?q=80&w=800&auto=format&fit=crop",
        width: 800,
        height: 600,
        alt: "Knightos Collections",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Shop All Collections | Knightos",
    description: "Explore the Knightos premium heavyweight streetwear catalog.",
  },
};

export default async function ShopPage() {
  // Query all active products directly from the database on the server (cached)
  const dbProducts = await getCachedProducts();

  // Serialize Prisma types (Decimals & Dates) to POJO (Plain Old JavaScript Objects)
  const products = dbProducts.map((product) => {
    const stocks = getEffectiveProductStocks(product);
    const inventory = stocks.reduce((sum, s) => sum + (s.quantity || 0), 0);
    const sizes = Array.from(new Set(stocks.map((s) => s.size).filter((v): v is string => Boolean(v))));
    const colors = Array.from(new Set(stocks.map((s) => s.color).filter((v): v is string => Boolean(v))));

    return {
      id: product.id,
      name: product.name,
      description: product.description,
      price: Number(product.price),
      categoryId: product.categoryId,
      images: product.images,
      inventory,
      sizes,
      colors,
      isFeatured: product.isFeatured,
      createdAt: typeof product.createdAt === "string" ? product.createdAt : (product.createdAt as Date).toISOString(),
      updatedAt: typeof product.updatedAt === "string" ? product.updatedAt : (product.updatedAt as Date).toISOString(),
      deletedAt: product.deletedAt ? (typeof product.deletedAt === "string" ? product.deletedAt : (product.deletedAt as Date).toISOString()) : null,
      category: product.category
        ? {
          id: product.category.id,
          name: product.category.name,
        }
        : null,
    };
  });

  return <ShopListing initialProducts={products} />;
}
