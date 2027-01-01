import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { db } from "@/lib/db";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { getCachedProducts } from "@/lib/queries";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const categoryId = searchParams.get("categoryId");
    const isFeatured = searchParams.get("isFeatured");

    let products = await getCachedProducts();

    if (categoryId) {
      products = products.filter((p) => p.categoryId === categoryId);
    }
    if (isFeatured === "true") {
      products = products.filter((p) => p.isFeatured);
    }

    return NextResponse.json(products);
  } catch (error) {
    console.error("[PRODUCTS_GET]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSessionOrJwt(req);

    if (!session || session.user.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { name, description, price, categoryId, images, inventory, sizes, colors, isFeatured } = body;

    if (!name || !description || !price || !categoryId) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    const product = await db.product.create({
      data: {
        name,
        description,
        price,
        categoryId,
        images,
        isFeatured: !!isFeatured,
      },
    });

    revalidateTag("products");
    return NextResponse.json(product);
  } catch (error) {
    console.error("[PRODUCTS_POST]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
