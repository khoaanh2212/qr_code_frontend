import { ChevronDown } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { JsonLd } from "@/components/json-ld";
import { localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { config } from "@/lib/config";
import { SITE_NAME } from "@/lib/site";

/** The guide's words: a QR type's (typePages) or a hosted page type's (hostedPages). */
export type GuideText = Omit<Messages["typePages"]["pages"]["url"], "linkLabel" | "title" | "description" | "intro"> & {
  /** A fifth question, on the pages that need one (the PDF page's free way). */
  q5?: string;
  a5?: string;
};

// "[anchor](/path)" in an answer: a link to another page of the site (catalog text only; no
// nested brackets in the anchor).
export const LINK = /\[([^\]]+)\]\((\/[a-z0-9-]+)\)/g;

/** An answer's text with its "[anchor](/path)" parts as links in the visitor's language. */
export function withLinks(text: string, locale: Locale): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    out.push(text.slice(last, m.index));
    out.push(
      <Link key={m.index} href={localizePath(locale, m[2])} className="text-foreground underline underline-offset-4 hover:text-accent">
        {m[1]}
      </Link>,
    );
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}

/** A BreadcrumbList "ProofQR > <name>" for the public page at `path` (without locale prefix). */
export function breadcrumbJsonLd(locale: Locale, path: string, name: string) {
  const crumbs: [string, string][] = [
    [SITE_NAME, "/"],
    [name, path],
  ];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map(([n, p], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: n,
      item: `${config.siteUrl}${localizePath(locale, p)}`,
    })),
  };
}

/** An FAQPage for a list of [question, answer] pairs; "[anchor](/path)" keeps only the anchor. */
export function faqJsonLd(items: readonly (readonly [string, string])[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a.replace(LINK, "$1") },
    })),
  };
}

/**
 * The text of one per-type page below the generator: how-to steps, details specific to the type
 * and its questions. All of it is server-rendered (the generator above it renders in the
 * browser), so this is what search engines read; collapsed answers are still in the HTML.
 */
export function TypeGuide({ page, faqTitle, locale }: { page: GuideText; faqTitle: string; locale: Locale }) {
  const steps = [page.step1, page.step2, page.step3];
  const faq: (readonly [string, string])[] = [
    [page.q1, page.a1],
    [page.q2, page.a2],
    [page.q3, page.a3],
    [page.q4, page.a4],
    ...(page.q5 && page.a5 ? [[page.q5, page.a5] as const] : []),
  ];
  return (
    <div className="grid gap-10 border-t border-border pt-8 lg:grid-cols-2 lg:gap-12">
      <div className="flex flex-col gap-10">
        <section aria-labelledby="how-to-heading" className="flex flex-col gap-4">
          <h2 id="how-to-heading" className="text-lg font-semibold">
            {page.howToTitle}
          </h2>
          <ol className="flex flex-col gap-3">
            {steps.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border text-sm font-medium tabular-nums"
                >
                  {i + 1}
                </span>
                <p className="max-w-prose pt-0.5 text-pretty">{step}</p>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="details-heading" className="flex flex-col gap-3">
          <h2 id="details-heading" className="text-lg font-semibold">
            {page.detailTitle}
          </h2>
          <p className="max-w-prose text-pretty text-muted">{page.detail1}</p>
          <p className="max-w-prose text-pretty text-muted">{page.detail2}</p>
        </section>
      </div>
      <section aria-labelledby="faq-heading" className="flex flex-col gap-4">
        <JsonLd data={faqJsonLd(faq)} />
        <h2 id="faq-heading" className="text-lg font-semibold">
          {faqTitle}
        </h2>
        <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
          {faq.map(([q, a]) => (
            <details key={q} className="group px-4">
              {/* A flex summary loses the native marker, so the chevron stands in for it. */}
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-3 font-medium [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <p className="max-w-prose pb-4 text-pretty text-muted">{withLinks(a, locale)}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
