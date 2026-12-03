import { ChevronDown, Mail } from "lucide-react";
import type { Messages } from "@/i18n/messages";
import { SALES_EMAIL } from "@/lib/site";

type T = Messages["pricing"];

/** Larger needs than the plans cover: a word with us by email (no sales form yet). */
export function EnterpriseBanner({ t }: { t: T }) {
  return (
    <section
      aria-labelledby="enterprise-heading"
      className="flex flex-col gap-4 rounded-lg bg-accent p-6 text-accent-foreground sm:flex-row sm:items-center sm:justify-between sm:p-10"
    >
      <div className="flex max-w-prose flex-col gap-2">
        <h2 id="enterprise-heading" className="text-2xl font-semibold tracking-tight">
          {t.enterprise.title}
        </h2>
        <p className="text-pretty">{t.enterprise.text}</p>
      </div>
      <a
        href={`mailto:${SALES_EMAIL}`}
        className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-md bg-surface px-4 font-semibold text-foreground hover:bg-surface/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-surface sm:self-auto"
      >
        <Mail aria-hidden="true" className="size-4" />
        {t.enterprise.cta}
      </a>
    </section>
  );
}

/** Billing questions, server-rendered (collapsed answers are still in the HTML). */
export function PricingFaq({ t }: { t: T }) {
  const f = t.faq;
  const items = [
    [f.q1, f.a1],
    [f.q2, f.a2],
    [f.q3, f.a3],
    [f.q4, f.a4],
    [f.q5, f.a5],
    [f.q6, f.a6],
    [f.q7, f.a7],
  ];
  return (
    <section aria-labelledby="pricing-faq-heading" className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <h2 id="pricing-faq-heading" className="text-center text-2xl font-semibold tracking-tight">
        {f.title}
      </h2>
      <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
        {items.map(([q, a]) => (
          <details key={q} className="group px-4">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 font-medium [&::-webkit-details-marker]:hidden">
              {q}
              <ChevronDown
                aria-hidden="true"
                className="size-4 shrink-0 text-muted transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <p className="max-w-prose pb-4 text-pretty text-muted">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
