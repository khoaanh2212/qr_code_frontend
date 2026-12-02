import type { Metadata } from "next";
import { loadPlans } from "@/features/pricing/load-plans";
import { EnterpriseBanner, PricingFaq } from "@/features/pricing/pricing-extras";
import { PricingPlans } from "@/features/pricing/pricing-plans";
import { alternatesFor } from "@/i18n/metadata";
import { getLocale, getMessages } from "@/i18n/server";
import { JsonLd } from "@/components/json-ld";
import { pricingJsonLd } from "@/features/pricing/pricing-json-ld";
import { localizePath } from "@/i18n/config";
import { config } from "@/lib/config";
import { SITE_NAME } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const t = (await getMessages()).pricing;
  return {
    title: { absolute: `${t.title} | ${SITE_NAME}` },
    description: t.description,
    alternates: alternatesFor(await getLocale(), "/pricing"),
  };
}

/**
 * /pricing (backend PLAN item 63), laid out after qr-code-generator.com's: the plans, an Enterprise
 * note and the billing questions. Prerendered per language with the plans from the API
 * (revalidated every five minutes); without the API at build, they load in the browser.
 */
export default async function PricingPage() {
  const locale = await getLocale();
  const t = (await getMessages()).pricing;
  const plans = await loadPlans();
  return (
    <div className="flex flex-col gap-16">
      {/* Only with the prices in the HTML: offers must match what the page shows. */}
      {plans?.length ? <JsonLd data={pricingJsonLd(plans, t.names, t.free.title, `${config.siteUrl}${localizePath(locale, "/pricing")}`)} /> : null}
      <div className="flex flex-col gap-10">
        <header className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-4xl font-semibold tracking-tight text-balance">{t.title}</h1>
          <p className="max-w-prose text-pretty text-muted">{t.intro}</p>
        </header>
        <PricingPlans t={t} locale={locale} initialPlans={plans} />
      </div>
      <EnterpriseBanner t={t} />
      <PricingFaq t={t} />
    </div>
  );
}
