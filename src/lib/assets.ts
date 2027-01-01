/**
 * Resolves static heavy media URLs (/models/*, /videos/*, /uploads/*) through
 * an optional Cloudflare R2 / S3 CDN public base URL when configured.
 *
 * Set `NEXT_PUBLIC_ASSETS_BASE_URL` (e.g. `https://cdn.knightos.in` or your
 * R2 public bucket URL) to offload bandwidth with zero egress cost.
 * When unset, assets load directly from `/public`.
 */
export function resolveAssetUrl(path: string): string {
  if (!path) return path;
  if (/^(https?:|data:|blob:)/i.test(path)) return path;

  const base = (process.env.NEXT_PUBLIC_ASSETS_BASE_URL || "").trim().replace(/\/+$/, "");
  if (!base) return path;

  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (
    normalized.startsWith("/models/") ||
    normalized.startsWith("/videos/") ||
    normalized.startsWith("/uploads/")
  ) {
    return `${base}${normalized}`;
  }
  return path;
}
