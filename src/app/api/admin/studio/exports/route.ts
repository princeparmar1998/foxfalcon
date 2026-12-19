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

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");

    const exports = await db.studioExport.findMany({
      where: projectId ? { projectId } : undefined,
      include: {
        project: {
          select: { name: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json(exports);
  } catch (error) {
    console.error("[STUDIO_EXPORTS_GET]", error);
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
    const { projectId, type, format, resolution, fileUrl } = body;

    if (!projectId || !type || !format || !fileUrl) {
      return new NextResponse("Missing export metadata", { status: 400 });
    }

    const record = await db.studioExport.create({
      data: {
        projectId,
        type,
        format,
        resolution: resolution || "1080p",
        fileUrl,
        status: "COMPLETED",
      },
    });

    return NextResponse.json(record, { status: 201 });
  } catch (error) {
    console.error("[STUDIO_EXPORTS_POST]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
