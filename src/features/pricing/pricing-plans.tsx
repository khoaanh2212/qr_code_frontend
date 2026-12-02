"use client";

import { RotateCw } from "lucide-react";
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
      <p className="text-center text-sm text-pretty text-muted">{t.paymentNote}</p>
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
      className={`flex flex-col rounded-lg border-2 bg-surface ${popular ? "border-accent" : "border-border"}`}
    >
      {/* Name, tagline and period in a tinted block inside the card, as on the reference layout
          (user's decision, 2026-12-01: the pricing page follows its look, in ProofQR's colours). */}
      <header className={`m-2 flex flex-col gap-1 rounded-md p-4 ${popular ? "bg-accent-soft" : "bg-foreground/[0.04]"}`}>
        <div className="flex items-start justify-between gap-3">
          <h2 id={ids.title} className="text-lg font-bold tracking-wide uppercase">
            {t.names[name]}
          </h2>
          {popular && (
            <span className="rounded-sm bg-foreground px-2 py-1 text-xs font-semibold text-background">{t.popular}</span>
          )}
        </div>
        <p className="text-sm text-muted">{t.taglines[name]}</p>
      {sellsMonth && sellsYear ? (
        <fieldset className="mt-3 flex rounded-full border border-control bg-surface p-0.5">
          <legend className="sr-only">{t.group}</legend>
          {(["year", "month"] as const).map((p) => (
            <label
              key={p}
              className="flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-full text-sm font-medium has-[:checked]:bg-foreground has-[:checked]:text-background has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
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
        <p className="mt-3 flex min-h-11 items-center text-sm font-medium text-muted">{t.yearOnly}</p>
      ) : null}
      </header>

      <div className="flex flex-1 flex-col gap-5 p-6">
      {price !== null && (
        // The month's share leads, the amount actually charged follows: how plans compare at a glance.
        <div aria-live="polite" className="flex flex-col items-center gap-1 text-center">
          <p className="flex items-baseline gap-1">
            <span className="text-4xl font-semibold tracking-tight tabular-nums">
              {/* The year's price over twelve months is rounded: "about", the exact charge follows. */}
              {period === "year" && <span aria-hidden="true">≈&nbsp;</span>}
              {money(period === "year" ? Math.round(price / 12) : price)}
            </span>
            <span className="text-sm text-muted">{t.perMonth}</span>
          </p>
          {period === "year" ? (
            <p className="text-sm text-muted tabular-nums">{format(t.billedYearly, { amount: money(price) })}</p>
          ) : (
            <p className="text-sm text-muted">{t.billedMonthly}</p>
          )}
          {yearlySaving > 0 && (
            <p className="mt-1 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-strong">{format(t.save, { percent: String(yearlySaving) })}</p>
          )}
        </div>
      )}

      <Link
        // Signed out, the plan page sends the visitor to log in (or sign up) and back here.
        href={`${localizePath(locale, "/app/account/plan")}?buy=${name}&period=${period}`}
        // Three cards, one action: the plan's name tells the links apart.
        aria-describedby={ids.title}
        className="inline-flex min-h-12 items-center justify-center rounded-md bg-accent px-4 font-semibold text-accent-foreground transition-opacity duration-150 hover:bg-accent-strong"
      >
        {t.cta}
      </Link>

      {/* Each limit as a measured value in its own box, then what it counts. */}
      <dl className="flex flex-col gap-2">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-3 text-sm">
            {/* dt first for assistive tech; the value box is drawn first. */}
            <dt className="order-2">{r.label}</dt>
            <dd className="order-1 flex min-h-8 min-w-28 shrink-0 whitespace-nowrap items-center justify-center rounded-[2px] border border-border bg-background px-2 font-mono text-xs font-medium tabular-nums">
              {r.value}
            </dd>
          </div>
        ))}
      </dl>
      </div>
    </article>
  );
}
