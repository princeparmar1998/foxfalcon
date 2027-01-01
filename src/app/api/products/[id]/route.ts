import { NextResponse } from "next/server";
import { getCachedProductById } from "@/lib/queries";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const product = await getCachedProductById(params.id);

    if (!product || product.deletedAt || product.name.startsWith("[DELETED]")) {
      return new NextResponse("Product not found", { status: 404 });
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error("[PRODUCT_GET]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
