import type { Locale } from "../../config";

/**
 * The privacy policy and the terms of service (backend PLAN item 59), one file per language,
 * loaded only by those two pages. Drafts: a lawyer reviews them before launch. Every statement
 * must stay true to what the API does (retention periods, processors); change them together.
 */
export interface LegalSection {
  /** The section's anchor (`/privacy#cookies`); the same in every language. */
  id: string;
  heading: string;
  paragraphs: string[];
}

export interface LegalDoc {
  title: string;
  /** The page's meta description. */
  description: string;
  intro: string;
  sections: LegalSection[];
}

export interface LegalContent {
  privacy: LegalDoc;
  terms: LegalDoc;
}

const loaders: Record<Locale, () => Promise<LegalContent>> = {
  en: () => import("./en").then((m) => m.legal),
  vi: () => import("./vi").then((m) => m.legal),
  es: () => import("./es").then((m) => m.legal),
  de: () => import("./de").then((m) => m.legal),
  fr: () => import("./fr").then((m) => m.legal),
  pt: () => import("./pt").then((m) => m.legal),
};

export function loadLegal(locale: Locale): Promise<LegalContent> {
  return loaders[locale]();
}
