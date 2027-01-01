import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { db } from "@/lib/db";
import { revalidateTag } from "next/cache";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const session = await getSessionOrJwt(req);

    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const showTrash = searchParams.get("trash") === "true";

    const products = await db.product.findMany({
      where: showTrash
        ? {
            OR: [
              { deletedAt: { not: null } },
              { name: { startsWith: "[DELETED]" } }
            ]
          }
        : {
            deletedAt: null,
            NOT: {
              name: { startsWith: "[DELETED]" }
            }
          },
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
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(products);
  } catch (error) {
    console.error("[PRODUCTS_GET]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSessionOrJwt(req);

    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { name, description, price, categoryName, inventory, image, images, colors, sizes, isFeatured, stockGroupId } = body;

    if (!name || !description || !price || !categoryName) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    // Safely find or create the category
    const category = await db.category.upsert({
      where: { name: categoryName },
      update: {},
      create: { name: categoryName },
    });

    // Create stock entries for each color/size combination
    const stockEntries: { colorId: string; sizeId: string; quantity: number; restockAlert: number }[] = [];

    // Ensure colors and sizes exist in master table
    const colorEntries = await Promise.all(
      (colors || []).map(async (colorName: string) => {
        const color = await db.color.upsert({
          where: { name: colorName },
          update: {},
          create: { name: colorName },
        });
        return { id: color.id, name: color.name };
      })
    );

    const sizeEntries = await Promise.all(
      (sizes || []).map(async (sizeName: string) => {
        const size = await db.size.upsert({
          where: { name: sizeName },
          update: {},
          create: { name: sizeName },
        });
        return { id: size.id, name: size.name };
      })
    );

    // Generate all color/size combinations for stock entries
    (sizes || []).forEach((sizeName: string) => {
      (colors || []).forEach((colorName: string) => {
        stockEntries.push({
          colorId: colorEntries.find(c => c.name === colorName)?.id || "",
          sizeId: sizeEntries.find(s => s.name === sizeName)?.id || "",
          quantity: inventory > 0 && colors.length > 0 && sizes.length > 0 ? Math.floor(parseInt(inventory) / (sizes.length * colors.length)) : 0,
          restockAlert: 5,
        });
      });
    });

    // Create the product first
    const product = await db.product.create({
      data: {
        name,
        description,
        price: parseFloat(price),
        images: Array.isArray(images) && images.length > 0
          ? images
          : image
            ? [image]
            : [],
        categoryId: category.id,
        isFeatured: !!isFeatured,
        stockGroupId: stockGroupId ? String(stockGroupId) : null,
        ...(!stockGroupId && stockEntries.length > 0
          ? {
              stocks: {
                create: stockEntries,
              },
            }
          : {}),
      },
      include: {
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

    revalidateTag("products");

    return NextResponse.json(product);
  } catch (error) {
    console.error("[PRODUCTS_POST]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
