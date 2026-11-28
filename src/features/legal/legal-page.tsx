import type { Metadata } from "next";
import { alternatesFor } from "@/i18n/metadata";
import { loadLegal } from "@/i18n/messages/legal";
import { getLocale, getMessages } from "@/i18n/server";
import { SITE_NAME } from "@/lib/site";
import { LegalDocument } from "./legal-document";

export type LegalKind = "privacy" | "terms";

/** The metadata of /privacy or /terms in the page's language. */
export async function legalMetadata(kind: LegalKind): Promise<Metadata> {
  const locale = await getLocale();
  const doc = (await loadLegal(locale))[kind];
  return {
    title: { absolute: `${doc.title} | ${SITE_NAME}` },
    description: doc.description,
    alternates: alternatesFor(locale, `/${kind}`),
  };
}

/** /privacy or /terms: a public page, prerendered per language. */
export async function LegalPage({ kind }: { kind: LegalKind }) {
  const locale = await getLocale();
  const t = await getMessages();
  const doc = (await loadLegal(locale))[kind];
  return <LegalDocument doc={doc} updated={t.legal.updated} />;
}
