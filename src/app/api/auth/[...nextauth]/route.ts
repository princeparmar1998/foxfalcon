import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth";

function syncRuntimeNextAuthUrl(req: Request) {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!host) return;
  const isLocal =
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("[::1]");
  const fwdProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const urlProto = req.url.startsWith("https://") ? "https" : "http";
  const proto = fwdProto || (isLocal ? urlProto : "https");
  process.env.NEXTAUTH_URL = `${proto}://${host}`;
}

const getHandler = (req: Request, ctx: any) => {
  syncRuntimeNextAuthUrl(req);
  return NextAuth(authOptions)(req, ctx);
};

const postHandler = (req: Request, ctx: any) => {
  syncRuntimeNextAuthUrl(req);
  return NextAuth(authOptions)(req, ctx);
};

export { getHandler as GET, postHandler as POST };
