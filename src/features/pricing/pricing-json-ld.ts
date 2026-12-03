import type { PlanOffer } from "@/lib/api/types";
import { SITE_NAME } from "@/lib/site";

const CURRENCY = "USD";

/**
 * SoftwareApplication with one monthly Offer per paid plan, from GET /v1/plans (the
 * prices the page shows). The free plan is always offered; a plan the catalog has no name for
 * is left out, as on the page.
 */
export function pricingJsonLd(plans: readonly PlanOffer[], names: Readonly<Record<string, string>>, freeName: string, url: string) {
  const paid = plans.flatMap((p) => {
    const name = Object.hasOwn(names, p.plan) ? names[p.plan] : undefined;
    if (name === undefined) return [];
    const cents = p.price_month_usd_cents;
    // loadPlans only casts the API's answer: anything but a real price is left out.
    if (typeof cents !== "number" || !Number.isFinite(cents)) return [];
    const price = cents / 100;
    return [
      {
        "@type": "Offer",
        name,
        price,
        priceCurrency: CURRENCY,
        priceSpecification: { "@type": "UnitPriceSpecification", price, priceCurrency: CURRENCY, billingDuration: "P1M" },
      },
    ];
  });
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url,
    offers: [{ "@type": "Offer", name: freeName, price: 0, priceCurrency: CURRENCY }, ...paid],
  };
}
