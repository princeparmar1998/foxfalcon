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

    const sizes = await db.size.findMany({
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

    return NextResponse.json(sizes);
  } catch (error) {
    console.error("[SIZES_GET]", error);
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

    if (!name) {
      return new NextResponse("Name is required", { status: 400 });
    }

    // Check if size already exists
    const existingSize = await db.size.findUnique({
      where: { name },
    });

    if (existingSize) {
      return new NextResponse("Size with this name already exists", { status: 409 });
    }

    const size = await db.size.create({
      data: {
        name,
      },
    });

    return NextResponse.json(size, { status: 201 });
  } catch (error) {
    console.error("[SIZES_POST]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}