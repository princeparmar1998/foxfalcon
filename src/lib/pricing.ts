export type CheckoutPaymentMethod = "UPI_QR" | "RAZORPAY" | "PARTIAL_COD" | "COD";

export const PRICING_RULES = {
  FREE_SHIPPING_THRESHOLD: 999,
  STANDARD_SHIPPING_FEE: 99,
  COD_HANDLING_FEE: 49,
  PARTIAL_COD_ADVANCE_AMOUNT: 99, // Advance collected via Razorpay on Partial COD
  UPI_PREPAID_MIN_SUBTOTAL: 499,
  UPI_PREPAID_DISCOUNT_RATE: 0.02, // 2% instant savings when paying via 0%-MDR UPI QR
  UPI_PREPAID_DISCOUNT_CAP: 100,
  LOYALTY_REWARD_AMOUNT: 100,
  LOYALTY_ORDER_INTERVAL: 7,
} as const;

export interface OrderPricingBreakdown {
  subtotal: number;
  shipping: number;
  codFee: number;
  upiDiscount: number;
  loyaltyDiscount: number;
  total: number;
  /** Amount charged online immediately via Razorpay / UPI */
  payableNow: number;
  /** Remaining amount to be collected on delivery by courier */
  codBalance: number;
}

/**
 * Computes consistent order totals across client summary UI and backend payment/checkout routes.
 * Catalog product prices are already GST-inclusive (Indian MRP standard).
 */
export function calculateOrderTotals({
  subtotal,
  paymentMethod,
  loyaltyReady,
  applyLoyaltyDiscount,
}: {
  subtotal: number;
  paymentMethod: CheckoutPaymentMethod;
  loyaltyReady: boolean;
  applyLoyaltyDiscount: boolean;
}): OrderPricingBreakdown {
  const safeSubtotal = Math.max(0, Number(subtotal.toFixed(2)));
  const shipping =
    safeSubtotal === 0 ||
    safeSubtotal <= 10 ||
    safeSubtotal >= PRICING_RULES.FREE_SHIPPING_THRESHOLD
      ? 0
      : PRICING_RULES.STANDARD_SHIPPING_FEE;

  const upiDiscount =
    paymentMethod === "UPI_QR" && safeSubtotal >= PRICING_RULES.UPI_PREPAID_MIN_SUBTOTAL
      ? Math.min(
          PRICING_RULES.UPI_PREPAID_DISCOUNT_CAP,
          Math.round(safeSubtotal * PRICING_RULES.UPI_PREPAID_DISCOUNT_RATE)
        )
      : 0;

  // Full COD pays ₹49 handling fee; Partial COD waives it as an advance-payment incentive
  const codFee =
    paymentMethod === "COD" && safeSubtotal > 0
      ? PRICING_RULES.COD_HANDLING_FEE
      : 0;

  const loyaltyDiscount =
    applyLoyaltyDiscount && loyaltyReady && safeSubtotal > 0
      ? PRICING_RULES.LOYALTY_REWARD_AMOUNT
      : 0;

  const total = Math.max(
    0,
    Number((safeSubtotal + shipping + codFee - upiDiscount - loyaltyDiscount).toFixed(2))
  );

  let payableNow = total;
  let codBalance = 0;

  if (paymentMethod === "COD") {
    payableNow = 0;
    codBalance = total;
  } else if (paymentMethod === "PARTIAL_COD") {
    const advance = Math.min(total, PRICING_RULES.PARTIAL_COD_ADVANCE_AMOUNT);
    payableNow = Number(advance.toFixed(2));
    codBalance = Math.max(0, Number((total - payableNow).toFixed(2)));
  }

  return {
    subtotal: safeSubtotal,
    shipping,
    codFee,
    upiDiscount,
    loyaltyDiscount,
    total,
    payableNow,
    codBalance,
  };
}
