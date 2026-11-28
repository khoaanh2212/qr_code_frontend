import type { Metadata } from "next";
import { loadPlans } from "@/features/pricing/load-plans";
import { PricingPlans } from "@/features/pricing/pricing-plans";
import { alternatesFor } from "@/i18n/metadata";
import { getLocale, getMessages } from "@/i18n/server";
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
 * /pricing (backend PLAN item 63): prerendered per language with the plans from the API
 * (revalidated every five minutes); without the API at build, they load in the browser.
 */
export default async function PricingPage() {
  const locale = await getLocale();
  const t = (await getMessages()).pricing;
  const plans = await loadPlans();
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">{t.title}</h1>
        <p className="max-w-prose text-pretty text-muted">{t.intro}</p>
      </header>
      <PricingPlans t={t} locale={locale} initialPlans={plans} />
    </div>
  );
}
