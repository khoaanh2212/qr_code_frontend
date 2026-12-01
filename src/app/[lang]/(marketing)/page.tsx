import type { Metadata } from "next";
import { HomeFaq, HowItWorks, TypesGrid } from "@/features/home/home-more";
import { CtaBand, HomeHero, QrBasics, UseCases } from "@/features/home/home-sections";
import { QrEditor } from "@/features/qr-editor/qr-editor";
import { alternatesFor } from "@/i18n/metadata";
import { getLocale, getMessages } from "@/i18n/server";
import { SITE_NAME } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getMessages();
  return {
    title: { absolute: `${t.home.title} | ${SITE_NAME}` },
    description: t.home.description,
    alternates: alternatesFor(await getLocale(), "/"),
  };
}

/** The home page, laid out after qr-code-generator.com's home (DESIGN.md "The Home Exception"). */
export default async function HomePage() {
  const t = await getMessages();
  const locale = await getLocale();
  return (
    <div className="flex flex-col gap-16">
      <HomeHero t={t.home}>
        <QrEditor t={t.generator} templates={t.templates} pageTypes={t.pages.types} locale={locale} />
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
