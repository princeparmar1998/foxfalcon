import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId") || undefined;

    const [stocks, products, colors, sizes] = await Promise.all([
      db.stock.findMany({
        where: productId ? { productId } : undefined,
        include: {
          product: { select: { id: true, name: true, images: true, price: true, deletedAt: true } },
          color: true,
          size: true,
        },
        orderBy: [{ product: { name: "asc" } }, { color: { name: "asc" } }, { size: { name: "asc" } }],
      }),
      db.product.findMany({
        where: { deletedAt: null, NOT: { name: { startsWith: "[DELETED]" } } },
        select: { id: true, name: true, images: true, price: true },
        orderBy: { name: "asc" },
      }),
      db.color.findMany({ orderBy: { name: "asc" } }),
      db.size.findMany({ orderBy: { name: "asc" } }),
    ]);

    return NextResponse.json({
      stocks: stocks.filter((s) => !s.product?.deletedAt),
      products,
      colors,
      sizes,
    });
  } catch (error) {
    console.error("[ADMIN_STOCK_GET]", error);
    return NextResponse.json({ error: "Failed to load stock inventory" }, { status: 500 });
  }
}

/**
 * Bulk create / upsert stock matrix (e.g. 1 design × 5 colors × 4 sizes = 20 rows).
 */
export async function POST(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { productId, colorIds, sizeIds, quantity = 1, restockAlert = 1, mode = "set" } =
      await req.json();

    if (!productId || !Array.isArray(colorIds) || colorIds.length === 0 || !Array.isArray(sizeIds) || sizeIds.length === 0) {
      return NextResponse.json(
        { error: "Select a product, at least 1 color, and at least 1 size." },
        { status: 400 }
      );
    }

    const qty = Math.max(0, Math.floor(Number(quantity) || 0));
    const alertQty = Math.max(0, Math.floor(Number(restockAlert) || 0));

    let count = 0;
    for (const colorId of colorIds) {
      for (const sizeId of sizeIds) {
        await db.stock.upsert({
          where: {
            productId_colorId_sizeId: { productId, colorId, sizeId },
          },
          update:
            mode === "add"
              ? { quantity: { increment: qty }, restockAlert: alertQty }
              : { quantity: qty, restockAlert: alertQty },
          create: {
            productId,
            colorId,
            sizeId,
            quantity: qty,
            restockAlert: alertQty,
          },
        });
        count++;
      }
    }

    revalidateTag("products");
    revalidateTag(`product-${productId}`);

    return NextResponse.json({ success: true, updatedCount: count });
  } catch (error: any) {
    console.error("[ADMIN_STOCK_POST]", error);
    return NextResponse.json(
      { error: error?.message || "Failed to generate stock matrix" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id, quantity, restockAlert } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "Stock ID is required" }, { status: 400 });
    }

    const updated = await db.stock.update({
      where: { id },
      data: {
        ...(quantity !== undefined ? { quantity: Math.max(0, Math.floor(Number(quantity))) } : {}),
        ...(restockAlert !== undefined ? { restockAlert: Math.max(0, Math.floor(Number(restockAlert))) } : {}),
      },
      include: { color: true, size: true },
    });

    revalidateTag("products");
    revalidateTag(`product-${updated.productId}`);

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[ADMIN_STOCK_PATCH]", error);
    return NextResponse.json({ error: "Failed to update stock" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Stock ID is required" }, { status: 400 });
    }

    const deleted = await db.stock.delete({ where: { id } });
    revalidateTag("products");
    revalidateTag(`product-${deleted.productId}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ADMIN_STOCK_DELETE]", error);
    return NextResponse.json({ error: "Failed to delete stock entry" }, { status: 500 });
  }
}
