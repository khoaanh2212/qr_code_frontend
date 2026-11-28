import type { LegalDoc } from "@/i18n/messages/legal";
import { format } from "@/i18n/config";
import { PRIVACY_EMAIL, TERMS_VERSION } from "@/lib/legal";
import { richText } from "./rich-text";

/**
 * The privacy policy or the terms (backend PLAN item 59): a heading, the version in force, an
 * introduction and anchored sections (`/privacy#cookies`). Plain text from the catalogs; the
 * contact address is the only link.
 */
export function LegalDocument({ doc, updated }: { doc: LegalDoc; updated: string }) {
  const email = (
    <a href={`mailto:${PRIVACY_EMAIL}`} className="font-medium text-accent underline-offset-4 hover:underline">
      {PRIVACY_EMAIL}
    </a>
  );
  return (
    <article className="mx-auto flex max-w-[68ch] flex-col gap-8">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold text-balance">{doc.title}</h1>
        <p className="text-sm text-muted">
          {richText(updated, { date: <time dateTime={TERMS_VERSION} className="font-mono tabular-nums">{TERMS_VERSION}</time> })}
        </p>
        <p className="text-pretty">{doc.intro}</p>
      </header>
      {doc.sections.map((s) => (
        <section key={s.id} id={s.id} className="flex scroll-mt-[calc(var(--header-h)+1.5rem)] flex-col gap-3">
          <h2 className="text-xl font-semibold">{s.heading}</h2>
          {s.paragraphs.map((p, i) => (
            <p key={i} className="text-pretty">
              {richText(p, { email })}
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}

/** Its date, in a page's metadata. */
export const legalUpdated = (template: string) => format(template, { date: TERMS_VERSION });
