import { describe, expect, it } from "vitest";
import type { PlanOffer } from "@/lib/api/types";
import { pricingJsonLd } from "./pricing-json-ld";

const limits = {} as PlanOffer["limits"];
const names = { starter: "Starter", advanced: "Advanced", professional: "Professional" };

describe("pricingJsonLd", () => {
  it("lists the free plan and every period a paid plan is sold for, in VND", () => {
    const plans: PlanOffer[] = [
      { plan: "free", price_month_vnd: null, price_year_vnd: null, limits },
      { plan: "starter", price_month_vnd: 199000, price_year_vnd: 1199000, limits },
      { plan: "advanced", price_month_vnd: null, price_year_vnd: 2999000, limits },
    ];
    expect(pricingJsonLd(plans, names, "Free", "http://localhost:3000/vi/pricing")).toEqual({
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "ProofQR",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: "http://localhost:3000/vi/pricing",
      offers: [
        { "@type": "Offer", name: "Free", price: 0, priceCurrency: "VND" },
        {
          "@type": "Offer",
          name: "Starter",
          price: 199000,
          priceCurrency: "VND",
          priceSpecification: { "@type": "UnitPriceSpecification", price: 199000, priceCurrency: "VND", billingDuration: "P1M" },
        },
        {
          "@type": "Offer",
          name: "Starter",
          price: 1199000,
          priceCurrency: "VND",
          priceSpecification: { "@type": "UnitPriceSpecification", price: 1199000, priceCurrency: "VND", billingDuration: "P1Y" },
        },
        {
          "@type": "Offer",
          name: "Advanced",
          price: 2999000,
          priceCurrency: "VND",
          priceSpecification: { "@type": "UnitPriceSpecification", price: 2999000, priceCurrency: "VND", billingDuration: "P1Y" },
        },
      ],
    });
  });

  it("leaves out a price that is not a finite number (the API's answer is only cast)", () => {
    const plans = [{ plan: "starter", price_month_vnd: "199000", price_year_vnd: Number.NaN, limits }] as unknown as PlanOffer[];
    expect(pricingJsonLd(plans, names, "Free", "u").offers).toHaveLength(1);
  });

  it("skips plans it has no name for (a plan the catalog does not know yet)", () => {
    const plans: PlanOffer[] = [{ plan: "enterprise", price_month_vnd: 1, price_year_vnd: null, limits }];
    expect(pricingJsonLd(plans, names, "Free", "u").offers).toEqual([{ "@type": "Offer", name: "Free", price: 0, priceCurrency: "VND" }]);
  });
});
