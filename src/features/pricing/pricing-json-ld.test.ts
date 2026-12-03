import { describe, expect, it } from "vitest";
import type { PlanOffer } from "@/lib/api/types";
import { pricingJsonLd } from "./pricing-json-ld";

const limits = {} as PlanOffer["limits"];
const names = { starter: "Starter", advanced: "Advanced", professional: "Professional" };

describe("pricingJsonLd", () => {
  it("lists the free plan and each paid plan's monthly price, in USD", () => {
    const plans: PlanOffer[] = [
      { plan: "free", price_month_usd_cents: null, limits },
      { plan: "starter", price_month_usd_cents: 500, limits },
      { plan: "advanced", price_month_usd_cents: 999, limits },
    ];
    expect(pricingJsonLd(plans, names, "Free", "http://localhost:3000/vi/pricing")).toEqual({
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "ProofQR",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: "http://localhost:3000/vi/pricing",
      offers: [
        { "@type": "Offer", name: "Free", price: 0, priceCurrency: "USD" },
        {
          "@type": "Offer",
          name: "Starter",
          price: 5,
          priceCurrency: "USD",
          priceSpecification: { "@type": "UnitPriceSpecification", price: 5, priceCurrency: "USD", billingDuration: "P1M" },
        },
        {
          "@type": "Offer",
          name: "Advanced",
          price: 9.99,
          priceCurrency: "USD",
          priceSpecification: { "@type": "UnitPriceSpecification", price: 9.99, priceCurrency: "USD", billingDuration: "P1M" },
        },
      ],
    });
  });

  it("leaves out a price that is not a finite number (the API's answer is only cast)", () => {
    const plans = [
      { plan: "starter", price_month_usd_cents: "500", limits },
      { plan: "advanced", price_month_usd_cents: Number.NaN, limits },
    ] as unknown as PlanOffer[];
    expect(pricingJsonLd(plans, names, "Free", "u").offers).toHaveLength(1);
  });

  it("skips plans it has no name for (a plan the catalog does not know yet)", () => {
    const plans: PlanOffer[] = [{ plan: "enterprise", price_month_usd_cents: 100, limits }];
    expect(pricingJsonLd(plans, names, "Free", "u").offers).toEqual([{ "@type": "Offer", name: "Free", price: 0, priceCurrency: "USD" }]);
  });
});
