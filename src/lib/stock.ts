import { revalidateTag } from "next/cache";
import { db } from "./db";

export interface NormalizedStockEntry {
  id: string;
  color: string;
  hexCode: string | null;
  size: string;
  quantity: number;
  source: "group" | "legacy";
}

/**
 * Returns the live authoritative stock entries for a product.
 * Prefers the linked StockGroup batch (stock-first inventory) when present;
 * otherwise falls back to legacy product-scoped Stock rows.
 */
export function getEffectiveProductStocks(product: {
  stockGroupId?: string | null;
  stockGroup?: {
    items?: Array<{
      id: string;
      quantity: number;
      color?: { name?: string; hexCode?: string | null } | null;
      size?: { name?: string } | null;
    }>;
  } | null;
  stocks?: Array<{
    id: string;
    quantity: number;
    color?: { name?: string; hexCode?: string | null } | null;
    size?: { name?: string } | null;
  }>;
}): NormalizedStockEntry[] {
  if (product.stockGroupId && Array.isArray(product.stockGroup?.items) && product.stockGroup.items.length > 0) {
    return product.stockGroup.items.map((item) => ({
      id: item.id,
      color: item.color?.name || "",
      hexCode: item.color?.hexCode || null,
      size: item.size?.name || "",
      quantity: Number(item.quantity) || 0,
      source: "group" as const,
    }));
  }

  return (product.stocks || []).map((s) => ({
    id: s.id,
    color: s.color?.name || "",
    hexCode: s.color?.hexCode || null,
    size: s.size?.name || "",
    quantity: Number(s.quantity) || 0,
    source: "legacy" as const,
  }));
}

/**
 * Idempotently restores stock for all items in a REJECTED or CANCELLED order.
 * Guarded by `Order.stockRestored` so repeated Reject/Cancel/Webhook events
 * can never double-increment inventory.
 */
export async function restoreOrderStock(orderId: string): Promise<{ restored: boolean; count: number }> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              stockGroupId: true,
            },
          },
        },
      },
    },
  });

  if (!order || order.stockRestored) {
    return { restored: false, count: 0 };
  }

  const affectedProductIds = new Set<string>();
  let restoredRows = 0;

  await db.$transaction(async (tx) => {
    // Re-check flag inside transaction to prevent race conditions
    const lock = await tx.order.updateMany({
      where: { id: orderId, stockRestored: false },
      data: { stockRestored: true },
    });
    if (lock.count === 0) return;

    for (const item of order.items) {
      if (!item.size && !item.color) continue;
      const groupId = item.product?.stockGroupId;
      affectedProductIds.add(item.productId);

      if (groupId) {
        const groupItem = await tx.stockGroupItem.findFirst({
          where: {
            stockGroupId: groupId,
            ...(item.size ? { size: { name: item.size } } : {}),
            ...(item.color ? { color: { name: item.color } } : {}),
          },
        });
        if (groupItem) {
          await tx.stockGroupItem.update({
            where: { id: groupItem.id },
            data: { quantity: { increment: item.quantity } },
          });
          restoredRows++;
          continue;
        }
      }

      const legacyRow = await tx.stock.findFirst({
        where: {
          productId: item.productId,
          ...(item.size ? { size: { name: item.size } } : {}),
          ...(item.color ? { color: { name: item.color } } : {}),
        },
      });
      if (legacyRow) {
        await tx.stock.update({
          where: { id: legacyRow.id },
          data: { quantity: { increment: item.quantity } },
        });
        restoredRows++;
      }
    }
  });

  if (restoredRows > 0) {
    revalidateTag("products");
    for (const pid of Array.from(affectedProductIds)) {
      revalidateTag(`product-${pid}`);
    }
  }

  return { restored: restoredRows > 0, count: restoredRows };
}
