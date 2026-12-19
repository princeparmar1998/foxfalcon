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

    const project = await db.studioProject.findUnique({
      where: { id: params.id },
      include: {
        garment: true,
        layers: {
          include: { asset: true },
          orderBy: { zIndex: "asc" },
        },
        exports: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!project) {
      return new NextResponse("Project not found", { status: 404 });
    }

    return NextResponse.json(project);
  } catch (error) {
    console.error("[STUDIO_PROJECT_GET]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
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

    const updated = await db.$transaction(async (tx) => {
      if (Array.isArray(layers)) {
        await tx.studioArtworkLayer.deleteMany({
          where: { projectId: params.id },
        });
      }

      return tx.studioProject.update({
        where: { id: params.id },
        data: {
          ...(name ? { name: String(name).trim() } : {}),
          ...(garmentId ? { garmentId } : {}),
          ...(garmentColor ? { garmentColor } : {}),
          ...(fabricType ? { fabricType } : {}),
          ...(materialConfig !== undefined ? { materialConfig } : {}),
          ...(lightingConfig !== undefined ? { lightingConfig } : {}),
          ...(backgroundConfig !== undefined ? { backgroundConfig } : {}),
          ...(cameraConfig !== undefined ? { cameraConfig } : {}),
          ...(animationConfig !== undefined ? { animationConfig } : {}),
          ...(thumbnailUrl !== undefined ? { thumbnailUrl } : {}),
          ...(Array.isArray(layers) && layers.length > 0
            ? {
                layers: {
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
                },
              }
            : {}),
        },
        include: {
          garment: true,
          layers: {
            include: { asset: true },
            orderBy: { zIndex: "asc" },
          },
        },
      });
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[STUDIO_PROJECT_PUT]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const source = await db.studioProject.findUnique({
      where: { id: params.id },
      include: { layers: true },
    });

    if (!source) {
      return new NextResponse("Project not found", { status: 404 });
    }

    const duplicate = await db.studioProject.create({
      data: {
        name: `${source.name} (Copy)`,
        garmentId: source.garmentId,
        garmentColor: source.garmentColor,
        fabricType: source.fabricType,
        materialConfig: source.materialConfig ?? undefined,
        lightingConfig: source.lightingConfig ?? undefined,
        backgroundConfig: source.backgroundConfig ?? undefined,
        cameraConfig: source.cameraConfig ?? undefined,
        animationConfig: source.animationConfig ?? undefined,
        thumbnailUrl: source.thumbnailUrl ?? undefined,
        userId: session.user.id,
        layers: source.layers.length > 0
          ? {
              create: source.layers.map((l) => ({
                assetId: l.assetId,
                name: l.name,
                zone: l.zone,
                x: l.x,
                y: l.y,
                scale: l.scale,
                rotation: l.rotation,
                opacity: l.opacity,
                flipX: l.flipX,
                flipY: l.flipY,
                zIndex: l.zIndex,
                visible: l.visible,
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

    return NextResponse.json(duplicate, { status: 201 });
  } catch (error) {
    console.error("[STUDIO_PROJECT_DUPLICATE]", error);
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

    await db.studioProject.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[STUDIO_PROJECT_DELETE]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
