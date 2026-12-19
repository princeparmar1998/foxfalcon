import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const session = await getSessionOrJwt(req);

    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const colors = await db.color.findMany({
      include: {
        stocks: {
          select: {
            productId: true,
            quantity: true,
          },
        },
        _count: {
          select: { stocks: true },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(colors);
  } catch (error) {
    console.error("[COLORS_GET]", error);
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
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const hexCode = typeof body.hexCode === "string" && body.hexCode.trim() ? body.hexCode.trim() : null;

    if (!name) {
      return new NextResponse("Name is required", { status: 400 });
    }

    // Check if color already exists
    const existingColor = await db.color.findUnique({
      where: { name },
    });

    if (existingColor) {
      return new NextResponse("Color with this name already exists", { status: 409 });
    }

    const color = await db.color.create({
      data: {
        name,
        hexCode,
      },
    });

    return NextResponse.json(color, { status: 201 });
  } catch (error) {
    console.error("[COLORS_POST]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}