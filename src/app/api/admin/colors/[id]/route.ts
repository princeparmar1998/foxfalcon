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

    const color = await db.color.findUnique({
      where: { id: params.id },
    });

    if (!color) {
      return new NextResponse("Color not found", { status: 404 });
    }

    return NextResponse.json(color);
  } catch (error) {
    console.error("[COLOR_GET]", error);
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
    const hexCode = body.hexCode === undefined
      ? undefined
      : (typeof body.hexCode === "string" && body.hexCode.trim() ? body.hexCode.trim() : null);

    if (name !== undefined && !name) {
      return new NextResponse("Color name cannot be empty", { status: 400 });
    }

    if (name) {
      const duplicate = await db.color.findFirst({
        where: { name, NOT: { id: params.id } },
      });
      if (duplicate) {
        return new NextResponse("Color with this name already exists", { status: 409 });
      }
    }

    const color = await db.color.update({
      where: { id: params.id },
      data: {
        ...(name ? { name } : {}),
        ...(hexCode !== undefined ? { hexCode } : {}),
      },
    });

    return NextResponse.json(color);
  } catch (error) {
    console.error("[COLOR_PATCH]", error);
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
      where: { colorId: params.id },
    });

    if (stockCount > 0) {
      return new NextResponse("Cannot delete color with existing stock entries", { status: 400 });
    }

    const color = await db.color.delete({
      where: { id: params.id },
    });

    return NextResponse.json(color);
  } catch (error) {
    console.error("[COLOR_DELETE]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}