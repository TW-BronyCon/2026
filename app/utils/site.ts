export const ARCHIVE_SITE_URL = "https://twbronycon.org/2026";

export function getShareBaseUrl(origin: string, baseURL: string): string {
  if (!origin) return `${ARCHIVE_SITE_URL}/`;
  return new URL(baseURL.endsWith("/") ? baseURL : `${baseURL}/`, origin).href;
}

export function toShareUrl(shareBase: string, path: string): string {
  return shareBase + (path.startsWith("/") ? path.slice(1) : path);
}

export function toShareImageUrl(
  shareBase: string,
  src?: string | null,
): string {
  if (src?.startsWith("//")) return new URL(src, shareBase).href;
  if (src && /^(?:https?:\/\/|data:)/i.test(src)) return src;
  return toShareUrl(shareBase, src || "/img/og-2026.png");
}
