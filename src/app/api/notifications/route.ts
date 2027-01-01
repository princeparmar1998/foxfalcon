import { NextResponse } from "next/server";
import { getSessionOrJwt } from "@/lib/jwt-auth";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

function buildVisibilityWhere(userId: string, role: string | undefined, scope: string | null) {
  const isAdmin = role === "ADMIN";
  if (isAdmin && scope === "admin") {
    return { audience: "ADMIN" as const };
  }
  if (isAdmin) {
    return {
      OR: [
        { audience: "ADMIN" as const },
        { userId, audience: "USER" as const },
      ],
    };
  }
  return { userId, audience: "USER" as const };
}

export async function GET(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session?.user?.id) {
      return NextResponse.json({ notifications: [], unreadCount: 0 }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope");
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit")) || 25));

    const where = buildVisibilityWhere(session.user.id, session.user.role, scope);

    const [notifications, unreadCount] = await Promise.all([
      db.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
      }),
      db.notification.count({
        where: { ...where, isRead: false },
      }),
    ]);

    return NextResponse.json({ notifications, unreadCount });
  } catch (error) {
    console.error("[NOTIFICATIONS_GET]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { id, markAllRead, scope } = body || {};
    const where = buildVisibilityWhere(session.user.id, session.user.role, scope ?? null);

    if (markAllRead) {
      await db.notification.updateMany({
        where: { ...where, isRead: false },
        data: { isRead: true },
      });
      return NextResponse.json({ success: true });
    }

    if (!id || typeof id !== "string") {
      return NextResponse.json({ error: "Notification id is required" }, { status: 400 });
    }

    await db.notification.updateMany({
      where: { id, ...where },
      data: { isRead: true },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[NOTIFICATIONS_PATCH]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSessionOrJwt(req);
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const scope = searchParams.get("scope");
    const clearAll = searchParams.get("clearAll") === "true";

    const where = buildVisibilityWhere(session.user.id, session.user.role, scope);

    if (clearAll) {
      await db.notification.deleteMany({ where });
      return NextResponse.json({ success: true });
    }

    if (!id) {
      return NextResponse.json({ error: "Notification id is required" }, { status: 400 });
    }

    await db.notification.deleteMany({
      where: { id, ...where },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[NOTIFICATIONS_DELETE]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
