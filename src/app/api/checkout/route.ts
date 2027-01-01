import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { db } from "@/lib/db";
import { getRazorpayCredentials, verifyRazorpaySignature } from "@/lib/razorpay";
import { resolveAuthoritativeCheckout } from "@/lib/server-pricing";
import type { CheckoutPaymentMethod } from "@/lib/pricing";
import { sendOrderNotificationEmail, sendUserOrderStatusEmail } from "@/lib/mail";
import { notifyLowStock, notifyOrderPlaced } from "@/lib/notifications";

const ALLOWED_METHODS = new Set<CheckoutPaymentMethod>([
  "UPI_QR",
  "RAZORPAY",
  "PARTIAL_COD",
  "COD",
]);

export async function POST(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const {
      items,
      addressId,
      paymentMethod = "COD",
      upiTransactionId,
      applyLoyaltyDiscount = false,
      razorpayPayment,
    } = await req.json();

    if (!ALLOWED_METHODS.has(paymentMethod)) {
      return NextResponse.json({ error: "Unsupported payment method" }, { status: 400 });
    }

    if (!addressId || typeof addressId !== "string") {
      return NextResponse.json({ error: "Shipping address is required" }, { status: 400 });
    }

    // Verify address belongs to authenticated user
    const address = await db.address.findFirst({
      where: { id: addressId, userId: session.user.id },
      select: { id: true },
    });
    if (!address) {
      return NextResponse.json({ error: "Invalid shipping address" }, { status: 403 });
    }

    // Authoritative server-side price, shipping, COD fee, UPI discount, and loyalty reward
    const { verifiedItems, pricing } = await resolveAuthoritativeCheckout({
      userId: session.user.id,
      items,
      paymentMethod,
      applyLoyaltyDiscount: Boolean(applyLoyaltyDiscount),
    });

    let paymentRef: string | null = null;

    if (paymentMethod === "UPI_QR") {
      const cleanUtr = typeof upiTransactionId === "string" ? upiTransactionId.trim() : "";
      if (cleanUtr.length < 8 || !/^[A-Za-z0-9_-]{8,40}$/.test(cleanUtr)) {
        return NextResponse.json(
          { error: "Please enter a valid UPI Transaction / UTR Reference ID (min 8 characters)." },
          { status: 400 }
        );
      }
      paymentRef = `upi:${cleanUtr}`;
    } else if (paymentMethod === "RAZORPAY" || paymentMethod === "PARTIAL_COD") {
      if (paymentMethod === "PARTIAL_COD" && pricing.codBalance <= 0) {
        return NextResponse.json(
          { error: "Partial COD is available only on orders above ₹99. Please choose Prepaid." },
          { status: 400 }
        );
      }
      const creds = getRazorpayCredentials();
      if (creds) {
        const orderId = razorpayPayment?.razorpay_order_id;
        const paymentId = razorpayPayment?.razorpay_payment_id;
        const signature = razorpayPayment?.razorpay_signature;
        const ok = verifyRazorpaySignature({
          orderId,
          paymentId,
          signature,
          keySecret: creds.keySecret,
        });
        if (!ok) {
          return NextResponse.json(
            { error: "Razorpay payment signature could not be verified." },
            { status: 400 }
          );
        }
        paymentRef = `rzp:${paymentId}`;
      } else {
        paymentRef = `rzp_sandbox:${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      }
    }

    // Prevent duplicate / replay submission using unique paymentRef
    if (paymentRef) {
      const existing = await db.order.findUnique({
        where: { stripeSessionId: paymentRef },
        select: { id: true },
      });
      if (existing) {
        return NextResponse.json(
          { error: "This payment reference has already been used for an order." },
          { status: 409 }
        );
      }
    }

    // COD starts as PENDING; prepaid & Partial COD (advance paid) start as PROCESSING
    const initialStatus = paymentMethod === "COD" ? "PENDING" : "PROCESSING";
    const initialCheckpoint = {
      status: initialStatus,
      title:
        paymentMethod === "PARTIAL_COD"
          ? `Partial COD Confirmed • ₹${pricing.payableNow} Advance Paid`
          : initialStatus === "PROCESSING"
            ? "Payment Confirmed • Queued for Dispatch"
            : "Order Placed",
      location: "Knightos Fulfillment Center",
      note:
        paymentMethod === "COD"
          ? "Cash on Delivery order received."
          : paymentMethod === "PARTIAL_COD"
            ? `₹${pricing.payableNow} advance paid via Razorpay. Balance ₹${pricing.codBalance} due on delivery.`
            : `Prepaid payment verified (${paymentMethod}).`,
      timestamp: new Date().toISOString(),
    };

    // Validate real stock availability (prefers linked StockGroup batch, falls back to legacy Stock)
    const stockUpdates: Array<{
      stockId: string;
      qty: number;
      productId: string;
      source: "group" | "legacy";
    }> = [];
    for (const item of verifiedItems) {
      if (item.size || item.color) {
        const prodMeta = await db.product.findUnique({
          where: { id: item.dbId },
          select: { stockGroupId: true },
        });

        if (prodMeta?.stockGroupId) {
          const groupItem = await db.stockGroupItem.findFirst({
            where: {
              stockGroupId: prodMeta.stockGroupId,
              ...(item.size ? { size: { name: item.size } } : {}),
              ...(item.color ? { color: { name: item.color } } : {}),
            },
            include: {
              size: { select: { name: true } },
              color: { select: { name: true } },
            },
          });
          if (groupItem) {
            if (groupItem.quantity < item.quantity) {
              return NextResponse.json(
                {
                  error: `Out of stock: Size ${groupItem.size.name} (${groupItem.color.name}) only has ${groupItem.quantity} left.`,
                },
                { status: 400 }
              );
            }
            stockUpdates.push({
              stockId: groupItem.id,
              qty: item.quantity,
              productId: item.dbId,
              source: "group",
            });
            continue;
          }
        }

        const stockRow = await db.stock.findFirst({
          where: {
            productId: item.dbId,
            ...(item.size ? { size: { name: item.size } } : {}),
            ...(item.color ? { color: { name: item.color } } : {}),
          },
          include: {
            size: { select: { name: true } },
            color: { select: { name: true } },
          },
        });
        if (stockRow) {
          if (stockRow.quantity < item.quantity) {
            return NextResponse.json(
              {
                error: `Out of stock: Size ${stockRow.size.name} (${stockRow.color.name}) only has ${stockRow.quantity} left.`,
              },
              { status: 400 }
            );
          }
          stockUpdates.push({
            stockId: stockRow.id,
            qty: item.quantity,
            productId: item.dbId,
            source: "legacy",
          });
        }
      }
    }

    const order = await db.order.create({
      data: {
        userId: session.user.id,
        addressId: address.id,
        totalAmount: pricing.total,
        advancePaid: pricing.payableNow,
        codBalance: pricing.codBalance,
        status: initialStatus,
        paymentMethod,
        stripeSessionId: paymentRef,
        currentLocation: "Order Received • Warehouse Queue",
        estimatedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        trackingHistory: [initialCheckpoint],
        items: {
          create: verifiedItems.map((item) => ({
            productId: item.dbId,
            quantity: item.quantity,
            price: item.unitPrice,
            size: item.size || null,
            color: item.color || null,
          })),
        },
      },
    });

    // Deduct stock atomically so other shoppers immediately see sold-out sizes as unavailable
    const lowStockAlerts: Array<{
      productId: string;
      productName: string;
      size: string;
      color: string;
      remainingQty: number;
    }> = [];
    if (stockUpdates.length > 0) {
      const updatedRows = await Promise.all(
        stockUpdates.map((su) =>
          su.source === "group"
            ? db.stockGroupItem
                .update({
                  where: { id: su.stockId },
                  data: { quantity: { decrement: su.qty } },
                  include: {
                    size: { select: { name: true } },
                    color: { select: { name: true } },
                    stockGroup: { select: { name: true } },
                  },
                })
                .then((row) => ({
                  quantity: row.quantity,
                  restockAlert: row.restockAlert,
                  productId: su.productId,
                  productName: row.stockGroup?.name || "Stock Batch",
                  size: row.size?.name || "",
                  color: row.color?.name || "",
                }))
            : db.stock
                .update({
                  where: { id: su.stockId },
                  data: { quantity: { decrement: su.qty } },
                  include: {
                    size: { select: { name: true } },
                    color: { select: { name: true } },
                    product: { select: { name: true } },
                  },
                })
                .then((row) => ({
                  quantity: row.quantity,
                  restockAlert: row.restockAlert,
                  productId: su.productId,
                  productName: row.product?.name || "Product",
                  size: row.size?.name || "",
                  color: row.color?.name || "",
                }))
        )
      );
      for (const row of updatedRows) {
        const threshold = Math.max(1, row.restockAlert ?? 1);
        if (row.quantity <= threshold) {
          lowStockAlerts.push({
            productId: row.productId,
            productName: row.productName,
            size: row.size,
            color: row.color,
            remainingQty: row.quantity,
          });
        }
      }
      revalidateTag("products");
      for (const pid of Array.from(new Set(stockUpdates.map((u) => u.productId)))) {
        revalidateTag(`product-${pid}`);
      }
    }

    // Send SMTP emails + real-time DB/SSE notifications
    // Awaited with allSettled so serverless hosts don't kill delivery before completion
    await Promise.allSettled([
      sendOrderNotificationEmail(order.id),
      sendUserOrderStatusEmail(order.id, initialStatus),
      notifyOrderPlaced({
        orderId: order.id,
        customerUserId: session.user.id,
        customerName: session.user.name || session.user.email,
        totalAmount: pricing.total,
        paymentMethod,
      }),
      ...lowStockAlerts.map((alert) => notifyLowStock(alert)),
    ]).then((results) => {
      results.forEach((r, idx) => {
        if (r.status === "rejected") {
          console.error(`[CHECKOUT_NOTIFY_ERROR_${idx}]`, r.reason);
        }
      });
    });

    return NextResponse.json({
      success: true,
      orderId: order.id,
      pricing,
    });
  } catch (error: any) {
    console.error("[CHECKOUT_POST]", error);
    const msg = error?.message || "Internal error";
    const status =
      msg.includes("No items") || msg.includes("Invalid") || msg.includes("no longer available")
        ? 400
        : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
