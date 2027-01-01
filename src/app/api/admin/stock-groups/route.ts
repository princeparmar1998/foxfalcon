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

    const [groups, colors, sizes, studioGarments] = await Promise.all([
      db.stockGroup.findMany({
        include: {
          items: {
            include: { color: true, size: true },
            orderBy: [{ color: { name: "asc" } }, { size: { name: "asc" } }],
          },
          products: {
            where: { deletedAt: null, NOT: { name: { startsWith: "[DELETED]" } } },
            select: { id: true, name: true, images: true, price: true },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      db.color.findMany({ orderBy: { name: "asc" } }),
      db.size.findMany({ orderBy: { name: "asc" } }),
      db.studioGarment.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          slug: true,
          category: true,
          gender: true,
          modelUrl: true,
          thumbnailUrl: true,
        },
        orderBy: { name: "asc" },
      }),
    ]);

    return NextResponse.json({
      groups: groups.map((g) => ({
        ...g,
        totalQuantity: g.items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0),
        colorCount: new Set(g.items.map((i) => i.colorId)).size,
        sizeCount: new Set(g.items.map((i) => i.sizeId)).size,
      })),
      colors,
      sizes,
      studioGarments,
    });
  } catch (error: any) {
    console.error("[STOCK_GROUPS_GET]", error);
    return NextResponse.json(
      { error: error?.message || "Failed to load stock groups" },
      { status: 500 }
    );
  }
}

/**
 * Creates a dynamic Stock-First inventory group with any number of
 * colors, sizes, per-variant quantities, and linked Studio 3D garment models.
 */
export async function POST(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      name,
      category = "T-Shirts",
      notes = "",
      images = [],
      studioGarmentIds = [],
      items = [],
    } = body;

    if (!name || !String(name).trim()) {
      return NextResponse.json({ error: "Stock batch name is required" }, { status: 400 });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Add at least 1 Color × Size variant" },
        { status: 400 }
      );
    }

    const cleanItems = items
      .filter((it: any) => it.colorId && it.sizeId)
      .map((it: any) => ({
        colorId: String(it.colorId),
        sizeId: String(it.sizeId),
        quantity: Math.max(0, Math.floor(Number(it.quantity) || 0)),
        restockAlert: Math.max(0, Math.floor(Number(it.restockAlert ?? 1) || 0)),
      }));

    if (cleanItems.length === 0) {
      return NextResponse.json({ error: "Valid color and size IDs are required" }, { status: 400 });
    }

    const group = await db.stockGroup.create({
      data: {
        name: String(name).trim(),
        category: String(category || "T-Shirts").trim(),
        notes: notes ? String(notes).trim() : null,
        images: Array.isArray(images)
          ? Array.from(new Set(images.map(String).filter(Boolean)))
          : [],
        studioGarmentIds: Array.isArray(studioGarmentIds)
          ? Array.from(new Set(studioGarmentIds.map(String).filter(Boolean)))
          : [],
        items: {
          create: cleanItems,
        },
      },
      include: {
        items: { include: { color: true, size: true } },
        products: { select: { id: true, name: true } },
      },
    });

    revalidateTag("products");
    return NextResponse.json(group, { status: 201 });
  } catch (error: any) {
    console.error("[STOCK_GROUPS_POST]", error);
    return NextResponse.json(
      { error: error?.message || "Failed to create stock group" },
      { status: 500 }
    );
  }
}

/**
 * Updates a StockGroup's metadata, linked Studio 3D models, and/or variant matrix.
 */
export async function PATCH(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { id, name, category, notes, images, studioGarmentIds, items, itemId, quantity, restockAlert } = body;

    // Fast single-cell inline update
    if (itemId && !id) {
      const updatedItem = await db.stockGroupItem.update({
        where: { id: String(itemId) },
        data: {
          ...(quantity !== undefined ? { quantity: Math.max(0, Math.floor(Number(quantity) || 0)) } : {}),
          ...(restockAlert !== undefined
            ? { restockAlert: Math.max(0, Math.floor(Number(restockAlert) || 0)) }
            : {}),
        },
        include: { color: true, size: true },
      });
      revalidateTag("products");
      return NextResponse.json(updatedItem);
    }

    if (!id) {
      return NextResponse.json({ error: "Stock group ID is required" }, { status: 400 });
    }

    // Avoid interactive $transaction timeout on Neon pooler by updating directly + parallel upserts
    const group = await db.stockGroup.update({
      where: { id: String(id) },
      data: {
        ...(name !== undefined ? { name: String(name).trim() } : {}),
        ...(category !== undefined ? { category: String(category).trim() } : {}),
        ...(notes !== undefined ? { notes: notes ? String(notes).trim() : null } : {}),
        ...(Array.isArray(images)
          ? {
              images: Array.from(new Set(images.map(String).filter(Boolean))),
            }
          : {}),
        ...(Array.isArray(studioGarmentIds)
          ? {
              studioGarmentIds: Array.from(
                new Set(studioGarmentIds.map(String).filter(Boolean))
              ),
            }
          : {}),
      },
    });

    if (Array.isArray(items)) {
      const validItems = items
        .filter((it: any) => it.colorId && it.sizeId)
        .map((it: any) => ({
          colorId: String(it.colorId),
          sizeId: String(it.sizeId),
          quantity: Math.max(0, Math.floor(Number(it.quantity) || 0)),
          restockAlert: Math.max(0, Math.floor(Number(it.restockAlert ?? 1) || 0)),
        }));

      const incomingKeys = new Set(validItems.map((it) => `${it.colorId}::${it.sizeId}`));

      await Promise.all(
        validItems.map((it) =>
          db.stockGroupItem.upsert({
            where: {
              stockGroupId_colorId_sizeId: {
                stockGroupId: group.id,
                colorId: it.colorId,
                sizeId: it.sizeId,
              },
            },
            update: { quantity: it.quantity, restockAlert: it.restockAlert },
            create: {
              stockGroupId: group.id,
              colorId: it.colorId,
              sizeId: it.sizeId,
              quantity: it.quantity,
              restockAlert: it.restockAlert,
            },
          })
        )
      );

      // Remove variants explicitly dropped from the matrix
      const existingItems = await db.stockGroupItem.findMany({
        where: { stockGroupId: group.id },
        select: { id: true, colorId: true, sizeId: true },
      });
      const toDelete = existingItems
        .filter((ex) => !incomingKeys.has(`${ex.colorId}::${ex.sizeId}`))
        .map((ex) => ex.id);
      if (toDelete.length > 0) {
        await db.stockGroupItem.deleteMany({ where: { id: { in: toDelete } } });
      }
    }

    const updated = await db.stockGroup.findUnique({
      where: { id: group.id },
      include: {
        items: { include: { color: true, size: true } },
        products: { select: { id: true, name: true } },
      },
    });

    revalidateTag("products");
    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("[STOCK_GROUPS_PATCH]", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update stock group" },
      { status: 500 }
    );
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
      return NextResponse.json({ error: "Stock group ID is required" }, { status: 400 });
    }

    const linkedProducts = await db.product.count({
      where: { stockGroupId: id, deletedAt: null },
    });
    if (linkedProducts > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete: ${linkedProducts} active product(s) are linked to this stock batch. Unlink them first.`,
        },
        { status: 400 }
      );
    }

    await db.stockGroup.delete({ where: { id } });
    revalidateTag("products");
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[STOCK_GROUPS_DELETE]", error);
    return NextResponse.json(
      { error: error?.message || "Failed to delete stock group" },
      { status: 500 }
    );
  }
}
