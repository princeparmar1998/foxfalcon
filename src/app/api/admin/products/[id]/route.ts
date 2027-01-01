import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSessionOrJwt(req);

    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const existingProduct = await db.product.findUnique({
      where: { id: params.id },
    });

    if (!existingProduct) {
      return new NextResponse("Product not found", { status: 404 });
    }

    // If active (not soft deleted yet), perform soft delete
    const isTrashed = existingProduct.deletedAt !== null || existingProduct.name.startsWith("[DELETED]");
    if (!isTrashed) {
      const product = await db.product.update({
        where: { id: params.id },
        data: {
          deletedAt: new Date(),
          isFeatured: false
        },
      });
      revalidateTag("products");
      revalidateTag(`product-${params.id}`);
      return NextResponse.json({ ...product, softDeleted: true });
    }

    // If already soft-deleted, perform permanent hard delete
    const orderItemCount = await db.orderItem.count({
      where: { productId: params.id },
    });

    if (orderItemCount > 0) {
      return new NextResponse("Cannot permanently delete product with existing orders", { status: 400 });
    }

    const product = await db.product.delete({
      where: { id: params.id },
    });

    revalidateTag("products");
    revalidateTag(`product-${params.id}`);
    return NextResponse.json({ ...product, hardDeleted: true });
  } catch (error) {
    console.error("[PRODUCT_DELETE]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSessionOrJwt(req);

    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { name, description, price, categoryName, inventory, image, images, sizes, colors, isFeatured, stockGroupId } = body;

    const data: any = {};
    if (name) data.name = name;
    if (description) data.description = description;
    if (price !== undefined) data.price = parseFloat(price);
    if (images !== undefined) {
      data.images = images;
    } else if (image !== undefined) {
      data.images = image ? [image] : [];
    }
    if (isFeatured !== undefined) data.isFeatured = !!isFeatured;
    if (stockGroupId !== undefined) data.stockGroupId = stockGroupId ? String(stockGroupId) : null;

    if (categoryName) {
      const category = await db.category.upsert({
        where: { name: categoryName },
        update: {},
        create: { name: categoryName },
      });
      data.categoryId = category.id;
    }

    const product = await db.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id: params.id },
        data,
      });

      if (!data.stockGroupId && Array.isArray(colors) && Array.isArray(sizes) && colors.length > 0 && sizes.length > 0) {
        const colorRecords = await Promise.all(
          colors.map((colorName: string) =>
            tx.color.upsert({
              where: { name: colorName },
              update: {},
              create: { name: colorName },
            })
          )
        );
        const sizeRecords = await Promise.all(
          sizes.map((sizeName: string) =>
            tx.size.upsert({
              where: { name: sizeName },
              update: {},
              create: { name: sizeName },
            })
          )
        );

        const totalInv = Math.max(0, parseInt(inventory) || 0);
        const combos = colorRecords.length * sizeRecords.length;
        const baseQty = Math.floor(totalInv / combos);
        let rem = totalInv % combos;

        await tx.stock.deleteMany({ where: { productId: params.id } });

        const stockRows: { productId: string; colorId: string; sizeId: string; quantity: number; restockAlert: number }[] = [];
        for (const s of sizeRecords) {
          for (const c of colorRecords) {
            const qty = baseQty + (rem > 0 ? 1 : 0);
            if (rem > 0) rem--;
            stockRows.push({
              productId: params.id,
              colorId: c.id,
              sizeId: s.id,
              quantity: qty,
              restockAlert: 5,
            });
          }
        }

        await tx.stock.createMany({ data: stockRows });
      }

      return tx.product.findUnique({
        where: { id: updated.id },
        include: {
          category: true,
          stockGroup: {
            include: {
              items: {
                include: {
                  color: true,
                  size: true,
                },
              },
            },
          },
          stocks: {
            include: {
              color: true,
              size: true,
            },
          },
        },
      });
    });

    revalidateTag("products");
    revalidateTag(`product-${params.id}`);
    return NextResponse.json(product);
  } catch (error) {
    console.error("[PRODUCT_PATCH]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
