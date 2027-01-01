import { db } from "@/lib/db";
import {
  calculateOrderTotals,
  PRICING_RULES,
  type CheckoutPaymentMethod,
  type OrderPricingBreakdown,
} from "@/lib/pricing";

export interface CheckoutItemInput {
  id: string;
  productId?: string;
  quantity: number;
  price?: number;
  size?: string;
  color?: string;
}

export interface VerifiedCheckoutItem {
  dbId: string;
  quantity: number;
  unitPrice: number;
  size?: string | null;
  color?: string | null;
}

export interface AuthoritativeCheckoutResult {
  verifiedItems: VerifiedCheckoutItem[];
  pricing: OrderPricingBreakdown;
  loyaltyReady: boolean;
}

/**
 * Resolves authoritative item prices from PostgreSQL and calculates shipping,
 * COD handling fees, prepaid UPI discount, and loyalty rewards on the server.
 */
export async function resolveAuthoritativeCheckout({
  userId,
  items,
  paymentMethod,
  applyLoyaltyDiscount,
}: {
  userId: string;
  items: CheckoutItemInput[];
  paymentMethod: CheckoutPaymentMethod;
  applyLoyaltyDiscount: boolean;
}): Promise<AuthoritativeCheckoutResult> {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("No items in cart");
  }

  const fallbackProduct = await db.product.findFirst({
    where: { deletedAt: null },
    select: { id: true, price: true },
  });
  if (!fallbackProduct) {
    throw new Error("Catalog must contain at least one product to check out");
  }

  const productIds = Array.from(
    new Set(items.map((i) => i.productId || i.id).filter(Boolean))
  );
  const dbProducts = await db.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, name: true, price: true, deletedAt: true },
  });
  const productMap = new Map(dbProducts.map((p) => [p.id, p]));

  const verifiedItems: VerifiedCheckoutItem[] = [];
  let subtotal = 0;

  for (const item of items) {
    const qty = Number(item.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      throw new Error("Invalid item quantity");
    }

    const lookupId = item.productId || item.id;
    const dbProduct = productMap.get(lookupId);
    if (dbProduct && dbProduct.deletedAt) {
      throw new Error(`Product "${dbProduct.name}" is no longer available`);
    }

    // Always use authoritative database price when product exists; guard custom design items cleanly
    const unitPrice = dbProduct
      ? Number(dbProduct.price)
      : Number.isFinite(Number(item.price)) && Number(item.price) >= 199
        ? Number(Number(item.price).toFixed(2))
        : Number(fallbackProduct.price);

    verifiedItems.push({
      dbId: dbProduct ? dbProduct.id : fallbackProduct.id,
      quantity: qty,
      unitPrice,
      size: item.size || null,
      color: item.color || null,
    });
    subtotal += unitPrice * qty;
  }

  const completedOrdersCount = await db.order.count({
    where: {
      userId,
      status: { notIn: ["CANCELLED", "REJECTED"] },
    },
  });
  const loyaltyReady =
    completedOrdersCount > 0 &&
    completedOrdersCount % PRICING_RULES.LOYALTY_ORDER_INTERVAL === 0;

  const pricing = calculateOrderTotals({
    subtotal,
    paymentMethod,
    loyaltyReady,
    applyLoyaltyDiscount,
  });

  return {
    verifiedItems,
    pricing,
    loyaltyReady,
  };
}
