import type { PlanOffer } from "@/lib/api/types";
import { SITE_NAME } from "@/lib/site";

const CURRENCY = "VND";

/**
 * SoftwareApplication with one Offer per plan and billing period, from GET /v1/plans (the
 * prices the page shows). The free plan is always offered; a plan the catalog has no name for
 * is left out, as on the page.
 */
export function pricingJsonLd(plans: readonly PlanOffer[], names: Readonly<Record<string, string>>, freeName: string, url: string) {
  const paid = plans.flatMap((p) => {
    const name = Object.hasOwn(names, p.plan) ? names[p.plan] : undefined;
    if (name === undefined) return [];
    const periods = [
      [p.price_month_vnd, "P1M"],
      [p.price_year_vnd, "P1Y"],
    ] as const;
    return periods.flatMap(([price, billingDuration]) =>
      // loadPlans only casts the API's answer: anything but a real price is left out.
      typeof price !== "number" || !Number.isFinite(price)
        ? []
        : [
            {
              "@type": "Offer",
              name,
              price,
              priceCurrency: CURRENCY,
              priceSpecification: { "@type": "UnitPriceSpecification", price, priceCurrency: CURRENCY, billingDuration },
            },
          ],
    );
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
