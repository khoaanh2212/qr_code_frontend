import type { PlanOffer } from "@/lib/api/types";
import { config } from "@/lib/config";

/**
 * The plans for the prerendered pricing page (backend PLAN item 63), so the prices are in its
 * HTML (search engines, link previews). Revalidated every five minutes like the API's cache;
 * null when the API cannot be reached (a build without the API): the page then loads them in
 * the browser.
 */
export async function loadPlans(): Promise<PlanOffer[] | null> {
  try {
    const res = await fetch(`${config.apiBaseUrl}/v1/plans`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(3000) });
    if (!res.ok) return null;
    const body = (await res.json()) as { plans?: unknown };
    return Array.isArray(body.plans) ? (body.plans as PlanOffer[]) : null;
  } catch {
    return null;
  }
}
