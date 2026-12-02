import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, TypeGuide } from "@/features/qr-type-pages/type-guide";
import { TypeLinks } from "@/features/qr-type-pages/type-links";
import { localizePath } from "@/i18n/config";
import { alternatesFor } from "@/i18n/metadata";
import { getLocale, getMessages } from "@/i18n/server";
import { qrPageLinks } from "@/lib/qr/type-pages";
import { USE_CASE_PAGES, industryPagePath, type UseCase } from "@/lib/qr/use-case-pages";
import { SITE_NAME } from "@/lib/site";

export async function industryPageMetadata(useCase: UseCase): Promise<Metadata> {
  const t = await getMessages();
  const text = t.useCasePages.pages[useCase];
  // No `openGraph`: it would replace the folder's opengraph-image (see typePageMetadata).
  return {
    title: { absolute: `${text.title} | ${SITE_NAME}` },
    description: text.description,
    alternates: alternatesFor(await getLocale(), industryPagePath(useCase)),
  };
}

/**
 * Industry page ("/qr-codes-for-restaurants"): four codes that help in that business, each
 * linking to the page that makes it, then the same guide and questions as a type page.
 */
export async function UseCasePage({ useCase }: { useCase: UseCase }) {
  const locale = await getLocale();
  const t = await getMessages();
  const text = t.useCasePages.pages[useCase];
  const labels = new Map([...qrPageLinks(t).map((l) => [l.path, l.label] as const), ["/barcode-generator", t.barcode.linkLabel]]);
  const ideas = USE_CASE_PAGES.find((p) => p.key === useCase)?.ideas ?? [];
  return (
    <div className="flex flex-col gap-12">
      <JsonLd data={breadcrumbJsonLd(locale, industryPagePath(useCase), text.linkLabel)} />
      <header className="flex flex-col items-start gap-4">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">{text.title}</h1>
        <p className="max-w-prose text-pretty text-muted">{text.intro}</p>
        <Link
          href={localizePath(locale, "/")}
          className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 font-medium text-accent-foreground transition-colors duration-150 hover:bg-accent-strong"
        >
          {t.useCasePages.cta}
        </Link>
      </header>
      <section aria-labelledby="ideas-heading" className="flex flex-col gap-4">
        <h2 id="ideas-heading" className="text-lg font-semibold">
          {t.useCasePages.ideasTitle}
        </h2>
        {/* One ruled list like the questions below, not a card grid: the CTA stays the one blue
            action, and each whole row leads to the page that makes that code. */}
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
          {ideas.map((path, i) => {
            const n = (i + 1) as 1 | 2 | 3 | 4;
            const id = `idea-${n}`;
            return (
              <li key={path}>
                {/* The row's name is its title and the page it opens; the sentence describes it. */}
                <Link
                  href={localizePath(locale, path)}
                  aria-labelledby={`${id}-title ${id}-target`}
                  aria-describedby={`${id}-text`}
                  className="group flex items-center gap-4 px-4 py-4 transition-colors duration-150 hover:bg-foreground/[0.03]"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span id={`${id}-title`} className="font-semibold">
                      {text[`idea${n}Title`]}
                    </span>
                    <span id={`${id}-text`} className="max-w-prose text-sm text-pretty text-muted">
                      {text[`idea${n}Text`]}
                    </span>
                    <span id={`${id}-target`} className="text-sm font-medium underline-offset-4 group-hover:underline">
                      {labels.get(path)}
                    </span>
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="size-5 shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <TypeGuide page={text} faqTitle={t.typePages.faq} locale={locale} />
      <TypeLinks locale={locale} t={t} />
    </div>
  );
}
