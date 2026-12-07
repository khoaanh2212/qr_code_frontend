import type { Metadata } from "next";
import { HeroBand } from "@/features/home/home-sections";
import { loadQrCatalog } from "@/features/qr-editor/load-qr-types";
import { PagePromo } from "@/features/qr-editor/page-promo";
import { QrEditor } from "@/features/qr-editor/qr-editor";
import { alternatesFor } from "@/i18n/metadata";
import { getLocale, getMessages } from "@/i18n/server";
import { hostedPagePath, type HostedPageType } from "@/lib/qr/type-pages";
import { SITE_NAME } from "@/lib/site";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, TypeGuide } from "./type-guide";
import { TypeLinks } from "./type-links";

/**
 * Public page of a hosted page type ("/pdf-qr-code"): what the page is, its sample in a phone
 * frame and the way to make one (a free account), then its guide and questions. Each slug has its
 * own static route folder, like the QR types' pages.
 */
export async function hostedPageMetadata(page: HostedPageType): Promise<Metadata> {
  const t = await getMessages();
  const locale = await getLocale();
  const text = t.hostedPages.pages[page];
  // No `openGraph`: it would replace the segment's opengraph-image (see typePageMetadata).
  return {
    title: { absolute: `${text.title} | ${SITE_NAME}` },
    description: text.description,
    alternates: alternatesFor(locale, hostedPagePath(page)),
  };
}

export async function HostedPage({ page }: { page: HostedPageType }) {
  const locale = await getLocale();
  const t = await getMessages();
  const text = t.hostedPages.pages[page];
  const words = t.pages.types[page];
  const promo = (
    <div className="grid gap-8 lg:grid-cols-2">
      <PagePromo t={t.generator} type={page} name={words.name} help={words.help} locale={locale} heading={text.linkLabel} />
    </div>
  );
  // A free static code exists for one social profile: its generator leads the social media page,
  // and the paid page of channels follows below the band (the social tab comes here). Every other
  // page type puts its sample on the band, on a Paper card like the generator's.
  const social = page === "social";
  const catalog = social ? await loadQrCatalog() : undefined;
  return (
    <div className="flex flex-col gap-12">
      <JsonLd data={breadcrumbJsonLd(locale, hostedPagePath(page), text.linkLabel)} />
      <HeroBand labelledBy="type-title">
        <header className="flex flex-col items-center gap-3 text-center">
          <h1 id="type-title" className="text-3xl font-semibold tracking-tight text-balance">
            {text.title}
          </h1>
          <p className="max-w-2xl text-lg text-pretty text-white/85">{text.intro}</p>
        </header>
        {social ? (
          <QrEditor t={t.generator} templates={t.templates} initialType="social" initialCatalog={catalog} locale={locale} />
        ) : (
          <div className="rounded-xl bg-background p-5 text-foreground shadow-lg sm:p-8">{promo}</div>
        )}
      </HeroBand>
      {social && promo}
      <TypeGuide page={text} faqTitle={t.typePages.faq} locale={locale} />
      <TypeLinks locale={locale} t={t} current={hostedPagePath(page)} />
    </div>
  );
}
