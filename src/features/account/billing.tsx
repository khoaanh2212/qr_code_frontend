"use client";

import { useEffect, useId, useRef, useState } from "react";
import { redirectToLogin } from "@/features/auth/require-session";
import { format, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { ApiError, publicApi, sessionApi } from "@/lib/api";
import type { BillingPeriod, PlanOffer, Subscription } from "@/lib/api/types";
import { formatDate } from "@/lib/format/time";

type T = Messages["account"]["plan"];

/** Polar's checkout or customer portal; anything else the API might send is never followed. */
export function safeBillingUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  try {
    const u = new URL(raw);
    const ok = u.protocol === "https:" && !u.username && !u.password && (u.hostname === "polar.sh" || u.hostname.endsWith(".polar.sh"));
    return ok ? u.href : null;
  } catch {
    return null;
  }
}

/** The translated text for a failed checkout or portal request, chosen by status (API messages are English). */
function errorText(error: unknown, c: T["checkout"]): string {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 409) return c.exists;
  if (status === 503) return c.unavailable;
  if (status === 403 || status === 404) return c.notAdmin;
  if (status === 429) return c.tooMany;
  return c.failed;
}

/**
 * POSTs to a billing endpoint, then leaves for the Polar URL it answers with. Busy stays on after
 * success (the page is leaving), and a ref blocks a second request before React re-renders.
 */
function useBillingRedirect(c: T["checkout"]) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sent = useRef(false);
  // Back from Polar through the back/forward cache, the page comes back as it left: busy.
  useEffect(() => {
    const reset = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      sent.current = false;
      setBusy(false);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  const go = async (path: string, body?: unknown) => {
    if (sent.current) return;
    sent.current = true;
    setBusy(true);
    setError(null);
    try {
      const res = await sessionApi.request<{ url?: unknown }>(path, body === undefined ? { method: "POST" } : { method: "POST", body });
      const url = safeBillingUrl(res.url);
      if (!url) throw new Error("not a Polar URL");
      window.location.assign(url);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return redirectToLogin();
      sent.current = false;
      setBusy(false);
      setError(errorText(e, c));
    }
  };
  return { busy, error, go };
}

const primary =
  "inline-flex min-h-11 items-center justify-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-strong aria-disabled:cursor-wait aria-disabled:opacity-60";
const secondary = "inline-flex min-h-11 items-center justify-center rounded-md border border-control bg-surface px-4 text-sm font-medium hover:bg-foreground/5";

/**
 * What the buyer is about to pay for, and the rules Polar applies, before any redirect (backend PLAN
 * item 69b). Nothing shows for a plan or period that is not sold.
 */
export function CheckoutConfirm({
  t,
  locale,
  workspaceId,
  plan,
  period,
  onCancel,
}: {
  t: T;
  locale: Locale;
  workspaceId: string;
  plan: string;
  period: BillingPeriod;
  onCancel: () => void;
}) {
  const uid = useId();
  const c = t.checkout;
  // undefined: loading; null: not sold for that period; "error": the plans could not be read.
  const [cents, setCents] = useState<number | null | "error" | undefined>(undefined);
  const { busy, error, go } = useBillingRedirect(c);

  useEffect(() => {
    const abort = new AbortController();
    publicApi
      .request<{ plans?: PlanOffer[] }>("/v1/plans", { signal: abort.signal })
      .then(({ plans }) => {
        const offer = Array.isArray(plans) ? plans.find((p) => p.plan === plan) : undefined;
        const v: unknown = period === "year" ? offer?.price_year_usd_cents : offer?.price_month_usd_cents;
        if (!abort.signal.aborted) setCents(typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);
      })
      .catch(() => {
        if (!abort.signal.aborted) setCents("error");
      });
    return () => abort.abort();
  }, [plan, period]);

  const cancel = (
    <button type="button" aria-disabled={busy || undefined} onClick={() => !busy && onCancel()} className={`${secondary} aria-disabled:opacity-60`}>
      {c.cancel}
    </button>
  );
  if (cents === "error") {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p role="alert" className="text-sm font-medium text-danger">
          {c.failed}
        </p>
        {cancel}
      </div>
    );
  }
  if (!cents || !Object.hasOwn(t.names, plan)) return null;
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "USD", minimumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100);

  return (
    <section aria-labelledby={`${uid}-title`} className="flex flex-col gap-4 rounded-lg border-2 border-accent bg-surface p-5">
      <div className="flex flex-col gap-1">
        <h3 id={`${uid}-title`} className="text-base font-semibold">
          {c.title}
        </h3>
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="text-lg font-semibold">{t.names[plan as keyof T["names"]]}</span>
          <span className="tabular-nums">{format(period === "year" ? c.priceYear : c.priceMonth, { price: money })}</span>
        </p>
      </div>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-pretty text-muted">
        <li>{period === "year" ? t.rules.renewYear : t.rules.renewMonth}</li>
        <li>{t.rules.upgrade}</li>
        <li>{t.rules.downgrade}</li>
        <li>{t.rules.cancel}</li>
        <li>{t.rules.limits}</li>
        <li>{t.rules.polar}</li>
      </ul>
      {error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          aria-disabled={busy || undefined}
          onClick={() => void go(`/v1/workspaces/${encodeURIComponent(workspaceId)}/checkout`, { plan, period, locale })}
          className={primary}
        >
          {busy ? c.paying : c.pay}
        </button>
        {cancel}
      </div>
    </section>
  );
}

/** The live subscription: plan, period, status, next renewal or end, and Polar's portal for owners and admins. */
export function SubscriptionSummary({
  t,
  locale,
  workspaceId,
  subscription,
  canManage,
}: {
  t: T;
  locale: Locale;
  workspaceId: string;
  subscription: Subscription;
  canManage: boolean;
}) {
  const uid = useId();
  const s = t.subscription;
  const { busy, error, go } = useBillingRedirect(t.checkout);
  const name = (map: Record<string, string>, key: string) => (Object.hasOwn(map, key) ? map[key] : key);
  const end = subscription.current_period_end ? formatDate(subscription.current_period_end, locale) : "";
  const facts = [
    name(t.names, subscription.plan),
    subscription.period ? s.periods[subscription.period] : "",
    name(s.statuses, subscription.status),
  ].filter(Boolean);

  return (
    <section aria-labelledby={`${uid}-title`} className="flex flex-col gap-3 border-t border-border pt-4">
      <h3 id={`${uid}-title`} className="text-sm font-semibold">
        {s.title}
      </h3>
      <p className="text-sm">{facts.join(" · ")}</p>
      {end && <p className="text-sm text-muted">{format(subscription.cancel_at_period_end ? s.ends : s.renews, { date: end })}</p>}
      {error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
      {canManage && (
        <button
          type="button"
          aria-disabled={busy || undefined}
          onClick={() => void go(`/v1/workspaces/${encodeURIComponent(workspaceId)}/billing-portal`)}
          className={`${secondary} w-fit aria-disabled:cursor-wait aria-disabled:opacity-60`}
        >
          {busy ? s.opening : s.manage}
        </button>
      )}
    </section>
  );
}
