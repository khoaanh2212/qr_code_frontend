import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { HomeFaq, HowItWorks, TypesGrid } from "@/features/home/home-more";
import { CtaBand, HomeHero, QrBasics, UseCases } from "@/features/home/home-sections";
import { loadQrCatalog } from "@/features/qr-editor/load-qr-types";
import { QrEditor } from "@/features/qr-editor/qr-editor";
import { localizePath } from "@/i18n/config";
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
  const site = config.siteUrl;
  const catalog = await loadQrCatalog();
  return (
    <div className="flex flex-col gap-16">
      {/* Organization and WebSite: the brand and site name Google shows in results. */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "Organization", "@id": `${site}/#organization`, name: SITE_NAME, url: `${site}/`, logo: `${site}/apple-icon` },
            {
              "@type": "WebSite",
              "@id": `${site}/#website`,
              name: SITE_NAME,
              url: `${site}${localizePath(locale, "/")}`,
              inLanguage: locale,
              publisher: { "@id": `${site}/#organization` },
            },
          ],
        }}
      />
      <HomeHero t={t.home}>
        <QrEditor t={t.generator} templates={t.templates} initialCatalog={catalog} locale={locale} />
      </HomeHero>
      <UseCases t={t.home} locale={locale} />
      <QrBasics t={t.home} />
      <HowItWorks t={t.home} />
      <CtaBand t={t.home} locale={locale} />
      <TypesGrid t={t} locale={locale} />
      <HomeFaq t={t.home} />
    </div>
  );
}
