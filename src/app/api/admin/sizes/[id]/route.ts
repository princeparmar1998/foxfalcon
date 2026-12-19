import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSessionOrJwt(req);

    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const size = await db.size.findUnique({
      where: { id: params.id },
    });

    if (!size) {
      return new NextResponse("Size not found", { status: 404 });
    }

    return NextResponse.json(size);
  } catch (error) {
    console.error("[SIZE_GET]", error);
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
    const name = typeof body.name === "string" ? body.name.trim() : undefined;

    if (name !== undefined && !name) {
      return new NextResponse("Size name cannot be empty", { status: 400 });
    }

    if (name) {
      const duplicate = await db.size.findFirst({
        where: { name, NOT: { id: params.id } },
      });
      if (duplicate) {
        return new NextResponse("Size with this name already exists", { status: 409 });
      }
    }

    const size = await db.size.update({
      where: { id: params.id },
      data: {
        ...(name ? { name } : {}),
      },
    });

    return NextResponse.json(size);
  } catch (error) {
    console.error("[SIZE_PATCH]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSessionOrJwt(req);

    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const stockCount = await db.stock.count({
      where: { sizeId: params.id },
    });

    if (stockCount > 0) {
      return new NextResponse("Cannot delete size with existing stock entries", { status: 400 });
    }

    const size = await db.size.delete({
      where: { id: params.id },
    });

    return NextResponse.json(size);
  } catch (error) {
    console.error("[SIZE_DELETE]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}