"use client";

import { Check, RotateCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { formatBytes } from "@/features/account/plan-usage";
import { format, localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { publicApi } from "@/lib/api";
import type { PlanOffer } from "@/lib/api/types";

type T = Messages["pricing"];
type Paid = keyof T["names"];
type State = { kind: "loading" } | { kind: "ready"; plans: PlanOffer[] } | { kind: "error"; retrying: boolean };

const PAID: readonly Paid[] = ["starter", "advanced", "professional"];
const POPULAR: Paid = "advanced";

/**
 * The plans and prices (backend PLAN item 63), laid out after qr-code-generator.com's pricing:
 * three paid cards, the middle one marked most popular, the starter card with its own
 * monthly/yearly switch (the others are sold by the year only), then the free plan. Prices and
 * limits come from the public GET /v1/plans, read in the browser: the marketing page stays a
 * prerendered file. Each card leads to the plan page with that plan and period chosen, where payOS takes the
 * payment (item 62).
 */
/** A plan list as GET /v1/plans sends it: anything else is an error, not a crash. */
function isPlanList(v: unknown): v is PlanOffer[] {
  return (
    Array.isArray(v) &&
    v.every((p) => typeof p === "object" && p !== null && typeof (p as PlanOffer).plan === "string" && typeof (p as PlanOffer).limits === "object")
  );
}

export function PricingPlans({ t, locale, initialPlans }: { t: T; locale: Locale; initialPlans?: PlanOffer[] | null }) {
  const uid = useId();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State>(() => (initialPlans ? { kind: "ready", plans: initialPlans } : { kind: "loading" }));
  // The server rendered the plans into the page (search engines, link previews): no request.
  const needed = !initialPlans || attempt > 0;

  useEffect(() => {
    if (!needed) return;
    const abort = new AbortController();
    publicApi
      .request<{ plans?: unknown }>("/v1/plans", { signal: abort.signal })
      .then((body) => {
        if (abort.signal.aborted) return;
        const plans = isPlanList(body.plans) ? body.plans : null;
        setState(plans ? { kind: "ready", plans } : { kind: "error", retrying: false });
      })
      .catch(() => {
        if (!abort.signal.aborted) setState({ kind: "error", retrying: false });
      });
    return () => abort.abort();
  }, [attempt, needed]);

  if (state.kind === "loading") {
    // Room for the cards, so the page does not jump when they arrive.
    return (
      <p role="status" className="min-h-96 text-sm text-muted">
        {t.loading}
      </p>
    );
  }
  if (state.kind === "error") {
    // The button stays mounted while retrying (aria-disabled), so focus stays on it.
    return (
      <div className="flex min-h-96 flex-col items-start gap-3">
        <p role="alert" className="text-sm">
          {t.loadError}
        </p>
        <button
          type="button"
          aria-disabled={state.retrying || undefined}
          onClick={() => {
            if (state.retrying) return;
            setState({ kind: "error", retrying: true });
            setAttempt((n) => n + 1);
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-control bg-surface px-3 text-sm font-medium hover:bg-foreground/5 aria-disabled:cursor-wait aria-disabled:opacity-60"
        >
          <RotateCw aria-hidden="true" className={`size-4 ${state.retrying ? "motion-safe:animate-spin" : ""}`} />
          {state.retrying ? t.loading : t.retry}
        </button>
      </div>
    );
  }

  const byName = new Map(state.plans.map((p) => [p.plan, p]));
  const free = byName.get("free");
  const freeId = `${uid}-free`;
  return (
    <div className="flex flex-col gap-10">
      <div className="grid gap-6 lg:grid-cols-3">
        {PAID.map((name) => {
          const plan = byName.get(name);
          // A plan sold for no period has nothing to buy: no card.
          return plan && (plan.price_month_vnd !== null || plan.price_year_vnd !== null) ? (
            <PlanCard key={name} t={t} locale={locale} name={name} plan={plan} />
          ) : null;
        })}
      </div>
      <p className="text-sm text-pretty text-muted">{t.paymentNote}</p>
      {free && (
        <section aria-labelledby={freeId} className="flex flex-col gap-2 border-t border-border pt-8">
          <h2 id={freeId} className="text-lg font-semibold">
            {t.free.title}
          </h2>
          <p className="max-w-prose text-pretty text-muted">
            {format(t.free.text, { codes: new Intl.NumberFormat(locale).format(free.limits.codes) })}
          </p>
          <Link
            href={localizePath(locale, "/register")}
            className="inline-flex min-h-11 w-fit items-center font-medium text-accent underline-offset-4 hover:underline"
          >
            {t.free.cta}
          </Link>
        </section>
      )}
    </div>
  );
}

function PlanCard({ t, locale, name, plan }: { t: T; locale: Locale; name: Paid; plan: PlanOffer }) {
  const ids = { title: useId(), period: useId() };
  const sellsMonth = plan.price_month_vnd !== null;
  const sellsYear = plan.price_year_vnd !== null;
  const [period, setPeriod] = useState<"year" | "month">(sellsYear ? "year" : "month");
  const money = (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "VND" }).format(n);
  const count = (n: number) => new Intl.NumberFormat(locale).format(n);
  const price = period === "year" ? plan.price_year_vnd : plan.price_month_vnd;
  const popular = name === POPULAR;
  const l = plan.limits;
  const rows: { label: string; value: string }[] = [
    { label: t.rows.codes, value: count(l.codes) },
    { label: t.rows.scans, value: l.scans_per_month === null ? t.unlimited : count(l.scans_per_month) },
    { label: t.rows.members, value: count(l.members) },
    { label: t.rows.storage, value: formatBytes(l.storage_bytes, locale) },
    { label: t.rows.templates, value: count(l.templates) },
    ...(l.api_requests_per_month > 0 ? [{ label: t.rows.api, value: count(l.api_requests_per_month) }] : []),
  ];
  // Whole numbers: floating point could floor 10% to 9%. Rounded down, never overstated.
  const twelveMonths = (plan.price_month_vnd ?? 0) * 12;
  const yearlySaving =
    plan.price_month_vnd && plan.price_year_vnd ? Math.floor(((twelveMonths - plan.price_year_vnd) * 100) / twelveMonths) : 0;

  return (
    <article
      aria-labelledby={ids.title}
      className={`flex flex-col gap-5 rounded-lg border bg-surface p-6 ${popular ? "border-accent" : "border-border"}`}
    >
      <header className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <h2 id={ids.title} className="text-lg font-semibold">
            {t.names[name]}
          </h2>
          {popular && (
            <span className="rounded-sm bg-accent/10 px-2 py-0.5 text-xs font-semibold text-accent">{t.popular}</span>
          )}
        </div>
        <p className="text-sm text-muted">{t.taglines[name]}</p>
      </header>

      {sellsMonth && sellsYear ? (
        <fieldset className="flex rounded-md border border-control p-0.5">
          <legend className="sr-only">{t.group}</legend>
          {(["year", "month"] as const).map((p) => (
            <label
              key={p}
              className="flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-[4px] text-sm font-medium has-[:checked]:bg-foreground has-[:checked]:text-background has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
            >
              <input
                type="radio"
                name={ids.period}
                value={p}
                checked={period === p}
                onChange={() => setPeriod(p)}
                className="sr-only"
              />
              {p === "year" ? t.yearly : t.monthly}
            </label>
          ))}
        </fieldset>
      ) : sellsYear ? (
        <p className="text-sm font-medium text-muted">{t.yearOnly}</p>
      ) : null}

      {price !== null && (
        <div aria-live="polite" className="flex flex-col gap-1">
          <p className="flex items-baseline gap-1">
            <span className="text-3xl font-semibold tracking-tight tabular-nums">{money(price)}</span>
            <span className="text-sm text-muted">{period === "year" ? t.perYear : t.perMonth}</span>
          </p>
          {period === "year" ? (
            <p className="text-sm text-muted tabular-nums">{format(t.aboutMonth, { amount: money(Math.round(price / 12)) })}</p>
          ) : (
            yearlySaving > 0 && <p className="text-sm text-muted">{format(t.save, { percent: String(yearlySaving) })}</p>
          )}
        </div>
      )}

      <Link
        // Signed out, the plan page sends the visitor to log in (or sign up) and back here.
        href={`${localizePath(locale, "/app/account/plan")}?buy=${name}&period=${period}`}
        // Three cards, one action: the plan's name tells the links apart.
        aria-describedby={ids.title}
        className={`inline-flex min-h-12 items-center justify-center rounded-md px-4 font-semibold transition-opacity duration-150 ${
          popular ? "bg-accent text-accent-foreground hover:opacity-90" : "border border-control bg-surface hover:bg-foreground/5"
        }`}
      >
        {t.cta}
      </Link>

      <dl className="flex flex-col gap-2 border-t border-border pt-5">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-4 text-sm">
            <dt className="flex items-center gap-2">
              <Check aria-hidden="true" className="size-4 shrink-0 text-muted" />
              {r.label}
            </dt>
            <dd className="font-medium tabular-nums">{r.value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
