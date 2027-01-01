import PusherServer from "pusher";

const appId = process.env.NEXT_PUBLIC_PUSHER_APP_ID;
const key = process.env.NEXT_PUBLIC_PUSHER_KEY;
const secret = process.env.PUSHER_SECRET;
const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;

// Server-only Pusher instance (client code must import from "@/lib/pusher-client")
export const pusherServer =
  appId &&
  key &&
  secret &&
  appId !== "your-pusher-id" &&
  key !== "your-pusher-key" &&
  secret !== "your-pusher-secret"
    ? new PusherServer({
        appId,
        key,
        secret,
        cluster: cluster || "mt1",
        useTLS: true,
      })
    : null;
