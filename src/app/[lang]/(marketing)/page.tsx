import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { HomeFaq, homeJsonLd, HowItWorks, PrintTips, StaticVsDynamic, TypesGrid, WhyProofQR } from "@/features/home/home-more";
import { CtaBand, HomeHero, QrBasics, UseCases } from "@/features/home/home-sections";
import { loadQrCatalog } from "@/features/qr-editor/load-qr-types";
import { QrEditor } from "@/features/qr-editor/qr-editor";
import { alternatesFor } from "@/i18n/metadata";
import { getLocale, getMessages } from "@/i18n/server";
import { config } from "@/lib/config";
import { SITE_NAME } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getMessages();
  return {
    title: { absolute: `${t.home.metaTitle} | ${SITE_NAME}` },
    description: t.home.description,
    alternates: alternatesFor(await getLocale(), "/"),
  };
}

/** The home page, laid out after qr-code-generator.com's home (DESIGN.md "The Home Exception"). */
export default async function HomePage() {
  const t = await getMessages();
  const locale = await getLocale();
  const catalog = await loadQrCatalog();
  return (
    <div className="flex flex-col gap-16">
      {/* The brand, the site name Google shows in results, and the free generator itself. */}
      <JsonLd data={homeJsonLd(config.siteUrl, locale, t.home.title)} />
      <HomeHero t={t.home}>
        <QrEditor t={t.generator} templates={t.templates} initialCatalog={catalog} locale={locale} />
      </HomeHero>
      <UseCases t={t.home} locale={locale} />
      <WhyProofQR t={t.home} />
      <QrBasics t={t.home} />
      <HowItWorks t={t.home} />
      <StaticVsDynamic t={t.home} />
      <CtaBand t={t.home} locale={locale} />
      <TypesGrid t={t} locale={locale} />
      <PrintTips t={t.home} />
      <HomeFaq t={t.home} />
    </div>
  );
}
