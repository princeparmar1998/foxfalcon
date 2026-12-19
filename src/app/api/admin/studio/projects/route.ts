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

    const projects = await db.studioProject.findMany({
      include: {
        garment: true,
        layers: {
          include: { asset: true },
          orderBy: { zIndex: "asc" },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(projects);
  } catch (error) {
    console.error("[STUDIO_PROJECTS_GET]", error);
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
    const {
      name,
      garmentId,
      garmentColor,
      fabricType,
      materialConfig,
      lightingConfig,
      backgroundConfig,
      cameraConfig,
      animationConfig,
      thumbnailUrl,
      layers,
    } = body;

    if (!name || !garmentId) {
      return new NextResponse("Project name and garmentId are required", { status: 400 });
    }

    const project = await db.studioProject.create({
      data: {
        name: String(name).trim(),
        garmentId,
        garmentColor: garmentColor || "#111114",
        fabricType: fabricType || "cotton-jersey",
        materialConfig: materialConfig ?? undefined,
        lightingConfig: lightingConfig ?? undefined,
        backgroundConfig: backgroundConfig ?? undefined,
        cameraConfig: cameraConfig ?? undefined,
        animationConfig: animationConfig ?? undefined,
        thumbnailUrl: thumbnailUrl ?? undefined,
        userId: session.user.id,
        layers: Array.isArray(layers) && layers.length > 0
          ? {
              create: layers.map((layer: any, idx: number) => ({
                assetId: layer.assetId,
                name: layer.name || `Layer ${idx + 1}`,
                zone: layer.zone || "front_chest",
                x: Number(layer.x) || 0,
                y: Number(layer.y) || 0,
                scale: Number(layer.scale) || 0.35,
                rotation: Number(layer.rotation) || 0,
                opacity: layer.opacity !== undefined ? Number(layer.opacity) : 1,
                flipX: Boolean(layer.flipX),
                flipY: Boolean(layer.flipY),
                zIndex: layer.zIndex !== undefined ? Number(layer.zIndex) : idx,
                visible: layer.visible !== undefined ? Boolean(layer.visible) : true,
              })),
            }
          : undefined,
      },
      include: {
        garment: true,
        layers: {
          include: { asset: true },
          orderBy: { zIndex: "asc" },
        },
      },
    });

    return NextResponse.json(project, { status: 201 });
  } catch (error) {
    console.error("[STUDIO_PROJECTS_POST]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
