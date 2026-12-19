import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { db } from "@/lib/db";
import { ensureStudioGarmentsSeeded, DEFAULT_STUDIO_GARMENTS } from "@/lib/studio/seed";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    await ensureStudioGarmentsSeeded();

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim().toLowerCase() || "";
    const gender = searchParams.get("gender") || "";
    const category = searchParams.get("category") || "";

    const garments = await db.studioGarment.findMany({
      where: {
        isActive: true,
        ...(gender && gender !== "ALL" ? { gender } : {}),
        ...(category && category !== "ALL" ? { category } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { category: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json(garments);
  } catch (error) {
    console.error("[STUDIO_GARMENTS_GET]", error);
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
    const category = typeof body.category === "string" ? body.category.trim() : "Custom";
    const gender = typeof body.gender === "string" ? body.gender.trim().toUpperCase() : "UNISEX";
    const modelUrl = typeof body.modelUrl === "string" ? body.modelUrl.trim() : "";
    const defaultColor = typeof body.defaultColor === "string" ? body.defaultColor.trim() : "#111114";
    const defaultFabric = typeof body.defaultFabric === "string" ? body.defaultFabric.trim() : "cotton-jersey";

    if (!name || !modelUrl) {
      return new NextResponse("Garment name and model URL are required", { status: 400 });
    }

    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const slug = `${baseSlug || "garment"}-${Date.now()}`;

    const fallbackZones = DEFAULT_STUDIO_GARMENTS[0].printZones;

    const garment = await db.studioGarment.create({
      data: {
        name,
        slug,
        gender,
        category,
        modelUrl,
        defaultColor,
        defaultFabric,
        printZones: body.printZones || fallbackZones,
      },
    });

    return NextResponse.json(garment, { status: 201 });
  } catch (error) {
    console.error("[STUDIO_GARMENTS_POST]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
