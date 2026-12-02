import { cacheLife } from "next/cache";
import { config } from "@/lib/config";
import type { QrCatalog } from "@/lib/qr/types";
import { sanitizeCatalog } from "./sanitize-catalog";

/**
 * The QR types for the prerendered generator pages, so their HTML holds the real editor and
 * nothing shifts when it hydrates (a shorter skeleton did). Cached like loadPlans; null when the
 * API cannot be reached (a build without the API): the editor then loads them in the browser.
 */
export async function loadQrCatalog(): Promise<QrCatalog | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  try {
    const res = await fetch(`${config.apiBaseUrl}/v1/qr/types`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const body = (await res.json()) as Partial<QrCatalog>;
    if (!Array.isArray(body.types) || !Array.isArray(body.formats)) return null;
    const catalog = sanitizeCatalog(body as QrCatalog);
    // No usable type: let the browser load it rather than prerender the error panel for everyone.
    return catalog.types.length > 0 ? catalog : null;
  } catch {
    return null;
  }
}
