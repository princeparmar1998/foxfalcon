import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const kbEntries = await db.freelanceKnowledge.findMany({
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(kbEntries);
  } catch (error: any) {
    console.error("[FREELANCE_KB_GET]", error);
    return NextResponse.json({ error: error.message || String(error) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { title, content, category } = await req.json();

    if (!title || !content) {
      return NextResponse.json({ error: "Missing required fields: title and content are mandatory." }, { status: 400 });
    }

    const newKb = await db.freelanceKnowledge.create({
      data: {
        title,
        content,
        category: category || "portfolio"
      }
    });

    return NextResponse.json(newKb);
  } catch (error: any) {
    console.error("[FREELANCE_KB_POST]", error);
    return NextResponse.json({ error: error.message || String(error) }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session || session.user?.role !== "ADMIN") {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing ID parameter" }, { status: 400 });
    }

    await db.freelanceKnowledge.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[FREELANCE_KB_DELETE]", error);
    return NextResponse.json({ error: error.message || String(error) }, { status: 500 });
  }
}
