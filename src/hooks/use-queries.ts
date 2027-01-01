"use client";

import { useCallback } from "react";
import {
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { adminApi, productsApi, reviewsApi } from "@/lib/api";

/**
 * 3-Tier Cache Freshness Constants
 * - Tier 1 (Catalog & Master Meta): 5 minutes
 * - Tier 2 (PDP Metadata, Reviews, Admin Lists): 60 seconds
 * - Tier 3 (Stock check at checkout, Razorpay payment): NEVER cached here — live server API only.
 */
export const TIER1_STALE_MS = 5 * 60 * 1000;
export const TIER2_STALE_MS = 60 * 1000;

export const queryKeys = {
  products: {
    all: ["products"] as const,
    list: (categoryId?: string, isFeatured?: boolean) =>
      [...queryKeys.products.all, "list", { categoryId: categoryId || null, isFeatured: isFeatured ?? null }] as const,
    detail: (id: string) => [...queryKeys.products.all, "detail", id] as const,
    reviews: (id: string) => [...queryKeys.products.all, "reviews", id] as const,
  },
  admin: {
    all: ["admin"] as const,
    productsAll: ["admin", "products"] as const,
    products: (trash?: boolean) => ["admin", "products", { trash: !!trash }] as const,
    orders: ["admin", "orders"] as const,
    stats: ["admin", "stats"] as const,
    customers: ["admin", "customers"] as const,
    reviews: ["admin", "reviews"] as const,
    colors: ["admin", "colors"] as const,
    sizes: ["admin", "sizes"] as const,
    stockGroups: ["admin", "stock-groups"] as const,
  },
};

const SHOWCASE_PREFIXES = ["drop-", "knightos-"];

export function isPrefetchableProductId(id?: string | null, href?: string | null): boolean {
  if (!id) return false;
  if (SHOWCASE_PREFIXES.some((prefix) => id.startsWith(prefix))) return false;
  if (href && !href.startsWith("/shop/")) return false;
  return true;
}

/* ------------------------------------------------------------------
 * Storefront Queries (Tier 1 & Tier 2)
 * ------------------------------------------------------------------ */

export function useProductsQuery(
  params?: { categoryId?: string; isFeatured?: boolean },
  initialData?: any[]
) {
  return useQuery({
    queryKey: queryKeys.products.list(params?.categoryId, params?.isFeatured),
    queryFn: () => productsApi.getAll(params?.categoryId, params?.isFeatured),
    initialData,
    staleTime: TIER1_STALE_MS,
  });
}

export function useProductDetailQuery(id: string, initialData?: any) {
  return useQuery({
    queryKey: queryKeys.products.detail(id),
    queryFn: () => productsApi.getById(id),
    initialData,
    enabled: isPrefetchableProductId(id),
    staleTime: TIER2_STALE_MS,
  });
}

export function useProductReviewsQuery(productId: string, initialData?: any[]) {
  return useQuery({
    queryKey: queryKeys.products.reviews(productId),
    queryFn: () => reviewsApi.getByProductId(productId),
    initialData,
    enabled: isPrefetchableProductId(productId),
    staleTime: TIER2_STALE_MS,
  });
}

/* ------------------------------------------------------------------
 * Hover / Intent Prefetch Helpers
 * ------------------------------------------------------------------ */

export function usePrefetchCatalog() {
  const queryClient = useQueryClient();

  return useCallback(() => {
    void queryClient.prefetchQuery({
      queryKey: queryKeys.products.list(),
      queryFn: () => productsApi.getAll(),
      staleTime: TIER1_STALE_MS,
    });
  }, [queryClient]);
}

export function usePrefetchProduct() {
  const queryClient = useQueryClient();

  return useCallback(
    (id?: string | null, href?: string | null) => {
      if (!isPrefetchableProductId(id, href) || !id) {
        // Showcase cards link to /shop — warm the catalog cache instead of 404ing /api/products/drop-*
        if (href === "/shop" || href?.startsWith("/shop?")) {
          void queryClient.prefetchQuery({
            queryKey: queryKeys.products.list(),
            queryFn: () => productsApi.getAll(),
            staleTime: TIER1_STALE_MS,
          });
        }
        return;
      }

      void queryClient.prefetchQuery({
        queryKey: queryKeys.products.detail(id),
        queryFn: () => productsApi.getById(id),
        staleTime: TIER2_STALE_MS,
      });

      void queryClient.prefetchQuery({
        queryKey: queryKeys.products.reviews(id),
        queryFn: () => reviewsApi.getByProductId(id),
        staleTime: TIER2_STALE_MS,
      });
    },
    [queryClient]
  );
}

/* ------------------------------------------------------------------
 * Admin Queries (Instant tab switching + silent background refresh)
 * ------------------------------------------------------------------ */

export function useAdminStatsQuery() {
  return useQuery({
    queryKey: queryKeys.admin.stats,
    queryFn: () => adminApi.getStats(),
    staleTime: TIER2_STALE_MS,
  });
}

export function useAdminOrdersQuery() {
  return useQuery({
    queryKey: queryKeys.admin.orders,
    queryFn: () => adminApi.getOrders(),
    staleTime: TIER2_STALE_MS,
  });
}

export function useAdminProductsQuery(trash = false) {
  return useQuery({
    queryKey: queryKeys.admin.products(trash),
    queryFn: () => adminApi.getProducts(trash),
    staleTime: TIER2_STALE_MS,
  });
}

export function useAdminCustomersQuery() {
  return useQuery({
    queryKey: queryKeys.admin.customers,
    queryFn: () => adminApi.getCustomers(),
    staleTime: TIER2_STALE_MS,
  });
}

export function useAdminReviewsQuery() {
  return useQuery({
    queryKey: queryKeys.admin.reviews,
    queryFn: () => adminApi.getReviews(),
    staleTime: TIER2_STALE_MS,
  });
}

export function useAdminColorsQuery() {
  return useQuery({
    queryKey: queryKeys.admin.colors,
    queryFn: () => adminApi.getColors(),
    staleTime: TIER1_STALE_MS,
  });
}

export function useAdminSizesQuery() {
  return useQuery({
    queryKey: queryKeys.admin.sizes,
    queryFn: () => adminApi.getSizes(),
    staleTime: TIER1_STALE_MS,
  });
}

export function useAdminStockGroupsQuery() {
  return useQuery({
    queryKey: queryKeys.admin.stockGroups,
    queryFn: async () => {
      const res = await fetch("/api/admin/stock-groups", { cache: "no-store" });
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data?.groups) ? data.groups : [];
    },
    staleTime: TIER2_STALE_MS,
  });
}

/* ------------------------------------------------------------------
 * Cache Invalidation Helpers
 * ------------------------------------------------------------------ */

export function invalidateProductCaches(queryClient: QueryClient, productId?: string) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.productsAll });
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.stats });
  void queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
  if (productId) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.products.detail(productId) });
  }
}

export function invalidateOrderCaches(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.orders });
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.stats });
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.customers });
}

export function invalidateReviewCaches(queryClient: QueryClient, productId?: string) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.reviews });
  if (productId) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.products.reviews(productId) });
  }
}

export function invalidateMetaCaches(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.colors });
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.sizes });
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.stockGroups });
  void queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
}
