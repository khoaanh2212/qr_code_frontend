import type { Metadata } from "next";
import { BarcodeMaker } from "@/features/barcode/barcode-maker";
import { alternatesFor } from "@/i18n/metadata";
import { getLocale, getMessages } from "@/i18n/server";
import { SITE_NAME } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const t = (await getMessages()).barcode;
  return {
    title: { absolute: `${t.title} | ${SITE_NAME}` },
    description: t.description,
    alternates: alternatesFor(await getLocale(), "/barcode-generator"),
  };
}

/** /barcode-generator (backend PLAN item 44d): EAN-13, UPC-A and GS1-128, rendered by the API. */
export default async function BarcodePage() {
  const t = await getMessages();
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">{t.barcode.title}</h1>
        <p className="max-w-prose text-pretty text-muted">{t.barcode.intro}</p>
      </header>
      <BarcodeMaker t={t.generator} b={t.barcode} />
    </div>
  );
}
