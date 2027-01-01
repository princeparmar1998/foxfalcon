import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const ALLOWED_ARTWORK_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/svg+xml",
  "image/webp",
]);

const ALLOWED_MODEL_EXTS = new Set([".glb", ".gltf"]);
const ALLOWED_EXPORT_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".webm"]);

export async function POST(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as unknown as File | null;
    const kind = ((formData.get("kind") as string) || "artwork").toLowerCase();

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    const maxBytes = kind === "model" ? 50 * 1024 * 1024 : kind === "export" ? 80 * 1024 * 1024 : 20 * 1024 * 1024;

    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: `File exceeds maximum size (${Math.round(maxBytes / 1024 / 1024)}MB)` },
        { status: 400 }
      );
    }

    if ((kind === "artwork" || kind === "background") && !ALLOWED_ARTWORK_TYPES.has(file.type) && ![".png", ".jpg", ".jpeg", ".svg", ".webp"].includes(ext)) {
      return NextResponse.json({ error: "Unsupported image format. Use PNG, JPG, SVG, or WebP." }, { status: 400 });
    }

    if (kind === "model" && !ALLOWED_MODEL_EXTS.has(ext)) {
      return NextResponse.json({ error: "Unsupported 3D model format. Use .glb or .gltf." }, { status: 400 });
    }

    if (kind === "export" && !ALLOWED_EXPORT_EXTS.has(ext)) {
      return NextResponse.json({ error: "Unsupported export format." }, { status: 400 });
    }

    const folder = kind === "model" ? "models" : kind === "export" ? "exports" : kind === "background" ? "backgrounds" : "artwork";
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const fileName = `${Date.now()}-${safeName}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    let url = "";
    try {
      const uploadDir = path.join(process.cwd(), "public", "uploads", "studio", folder);
      await fs.mkdir(uploadDir, { recursive: true });
      await fs.writeFile(path.join(uploadDir, fileName), buffer);
      url = `/uploads/studio/${folder}/${fileName}`;
    } catch {
      const mimeType = file.type || "application/octet-stream";
      url = `data:${mimeType};base64,${buffer.toString("base64")}`;
    }

    if (kind === "artwork") {
      const asset = await db.studioArtworkAsset.create({
        data: {
          name: file.name,
          fileUrl: url,
          mimeType: file.type || "image/png",
          fileSize: file.size,
        },
      });
      return NextResponse.json({ url, asset }, { status: 201 });
    }

    return NextResponse.json({ url }, { status: 201 });
  } catch (error) {
    console.error("[STUDIO_UPLOAD]", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const kind = searchParams.get("kind");

    if (kind === "background") {
      const bgDir = path.join(process.cwd(), "public", "uploads", "studio", "backgrounds");
      try {
        const files = await fs.readdir(bgDir);
        const items = files
          .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
          .sort()
          .reverse()
          .map((f) => ({
            name: f.replace(/^\d+-/, ""),
            url: `/uploads/studio/backgrounds/${f}`,
          }));
        return NextResponse.json(items);
      } catch {
        return NextResponse.json([]);
      }
    }

    const assets = await db.studioArtworkAsset.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json(assets);
  } catch (error) {
    console.error("[STUDIO_ARTWORK_LIST]", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
