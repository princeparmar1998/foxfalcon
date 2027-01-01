import PusherClient from "pusher-js";

const key = process.env.NEXT_PUBLIC_PUSHER_KEY;
const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;

// Client-only Pusher instance so client bundles never pull in the Node `pusher` server SDK
export const pusherClient =
  typeof window !== "undefined" && key && key !== "your-pusher-key"
    ? new (
        (PusherClient as unknown as { default?: typeof PusherClient }).default ||
        PusherClient
      )(key, {
        cluster: cluster || "mt1",
      })
    : null;
