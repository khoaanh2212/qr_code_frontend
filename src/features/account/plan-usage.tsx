"use client";

import { RotateCw } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { CheckoutConfirm, SubscriptionSummary } from "@/features/account/billing";
import { PlanLink } from "@/features/account/plan-link";
import { useWorkspace, redirectToLogin } from "@/features/auth/require-session";
import { format, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { ApiError, sessionApi } from "@/lib/api";
import type { Subscription, WorkspaceDetail } from "@/lib/api/types";

type T = Messages["account"]["plan"];
type Meter = {
  key: keyof T["meters"];
  used: number;
  /** null: unlimited. */
  limit: number | null;
  show: (n: number) => string;
  note?: string;
  /** Shown, not enforced by the API: never says "limit reached". */
  soft?: boolean;
};
type State = { kind: "loading" } | { kind: "ready"; workspace: WorkspaceDetail } | { kind: "error" };

/** Polar statuses that still hold the plan (the API refuses a second checkout for them). */
const LIVE = ["active", "trialing", "past_due"];
const isLive = (s: Subscription | null | undefined): s is Subscription => !!s && LIVE.includes(s.status);
/** Back from Polar the webhook lands a few seconds later: read the workspace every 2 s, ten times at most. */
const POLL_MS = 2000;
const POLLS = 10;
/** Drops ?buy, ?period and ?checkout; Next.js syncs useSearchParams with history.replaceState. */
const clearQuery = () => window.history.replaceState(null, "", window.location.pathname);

/** The plan and usage of the workspace the app works in (the switcher's choice). */
export function PlanUsage({ t, locale }: { t: T; locale: Locale }) {
  const workspace = useWorkspace();
  if (!workspace) return null;
  // Keyed: another workspace starts from loading, never from the previous one's meters.
  return <PlanUsageView key={workspace.id} t={t} locale={locale} workspaceId={workspace.id} />;
}

/**
 * The plan's name and one meter per limit (backend PLAN items 60, 61): codes, scans this month,
 * file storage, templates, members. A full meter says what that means; scans never stop codes.
 * Also the Polar subscription (item 69b): `?buy=<plan>&period=<month|year>` from the pricing page
 * asks for a confirmation before the checkout, `?checkout=done` waits for the webhook.
 */
export function PlanUsageView({ t, locale, workspaceId }: { t: T; locale: Locale; workspaceId: string }) {
  const uid = useId();
  const params = useSearchParams();
  const buy = params.get("buy");
  const period = params.get("period");
  const buyPeriod = period === "month" || period === "year" ? period : null;
  const done = params.get("checkout") === "done";
  const [attempt, setAttempt] = useState(0);
  const [polls, setPolls] = useState(0);
  const [state, setState] = useState<State>({ kind: "loading" });
  const subscription = state.kind === "ready" ? state.workspace.subscription : null;
  const waiting = done && state.kind === "ready" && !isLive(subscription);
  const arrived = done && isLive(subscription);

  useEffect(() => {
    if (!waiting || polls >= POLLS) return;
    const id = setTimeout(() => setPolls((n) => n + 1), POLL_MS);
    return () => clearTimeout(id);
  }, [waiting, polls]);

  useEffect(() => {
    if (arrived) clearQuery();
  }, [arrived]);

  useEffect(() => {
    const abort = new AbortController();
    sessionApi
      .request<{ workspace: WorkspaceDetail }>(`/v1/workspaces/${encodeURIComponent(workspaceId)}`, { signal: abort.signal })
      .then(({ workspace }) => {
        if (!abort.signal.aborted) setState({ kind: "ready", workspace });
      })
      .catch((error: unknown) => {
        if (abort.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) return redirectToLogin();
        // A failed poll after ?checkout=done keeps the page; the next poll tries again.
        setState((prev) => (prev.kind === "ready" ? prev : { kind: "error" }));
      });
    return () => abort.abort();
  }, [workspaceId, attempt, polls]);

  if (state.kind === "loading") {
    return (
      <p role="status" className="text-sm text-muted">
        {t.loading}
      </p>
    );
  }
  if (state.kind === "error") {
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p className="text-sm">{t.loadError}</p>
        <button
          type="button"
          onClick={() => {
            setState({ kind: "loading" });
            setAttempt((n) => n + 1);
          }}
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-control bg-surface px-3 text-sm font-medium hover:bg-foreground/5"
        >
          <RotateCw aria-hidden="true" className="size-4" />
          {t.retry}
        </button>
      </div>
    );
  }

  const { plan, limits, usage } = state.workspace;
  const count = (n: number) => new Intl.NumberFormat(locale).format(n);
  const bytes = (n: number) => formatBytes(n, locale);
  const rows: Meter[] = [
    { key: "codes", used: usage.codes, limit: limits.codes, show: count },
    { key: "scans", used: usage.scans_this_month, limit: limits.scans_per_month, show: count, note: t.scansNote, soft: true },
    { key: "storage", used: usage.storage_bytes, limit: limits.storage_bytes, show: bytes },
    { key: "templates", used: usage.templates, limit: limits.templates, show: count },
    { key: "members", used: usage.members, limit: limits.members, show: count, soft: true },
    // Requests made with API keys (backend PLAN item 67), only on plans that include the API.
    ...(limits.api_requests_per_month > 0
      ? [{ key: "api" as const, used: usage.api_requests_this_month ?? 0, limit: limits.api_requests_per_month, show: count }]
      : []),
  ];
  const planName = Object.hasOwn(t.names, plan) ? t.names[plan as keyof T["names"]] : plan;
  const role = state.workspace.role;
  const canBuy = role === "owner" || role === "admin";

  return (
    <section aria-labelledby={`${uid}-title`} className="flex max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 id={`${uid}-title`} className="text-lg font-semibold">
          {t.title}
        </h2>
        <p className="text-sm">{format(t.current, { plan: planName })}</p>
      </div>
      {waiting && (
        <p role="status" className="text-sm font-medium">
          {polls >= POLLS ? t.checkout.late : t.checkout.done}
        </p>
      )}
      {buy && buyPeriod && !done &&
        (isLive(subscription) ? (
          <p className="text-sm">{t.checkout.exists}</p>
        ) : !canBuy ? (
          <p className="text-sm">{t.checkout.notAdmin}</p>
        ) : (
          <CheckoutConfirm key={`${buy}-${buyPeriod}`} t={t} locale={locale} workspaceId={workspaceId} plan={buy} period={buyPeriod} onCancel={clearQuery} />
        ))}
      {isLive(subscription) && (
        <SubscriptionSummary t={t} locale={locale} workspaceId={workspaceId} subscription={subscription} canManage={canBuy} />
      )}
      <ul className="flex flex-col gap-5">
        {rows.map((r) => {
          const id = `${uid}-${r.key}`;
          // Only the limits the API enforces (codes, storage, templates) say "limit reached": scans
          // never stop codes, and members are bounded once invites exist (backend PLAN item 66).
          const limit = r.limit;
          const full = !r.soft && limit !== null && limit > 0 && r.used >= limit;
          return (
            <li key={r.key} className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span id={id} className="text-sm font-medium">
                  {t.meters[r.key]}
                </span>
                <span className="font-mono text-sm text-muted tabular-nums">
                  {format(t.of, { used: r.show(r.used), limit: limit === null ? t.unlimited : r.show(limit) })}
                </span>
              </div>
              {/* A drawn meter: the native one takes the browser's own green. Usage is state, so the
                  fill is Signal Blue; an enforced limit reached turns it to the danger colour. A
                  limit of 0 has nothing to measure: the text above says it. */}
              {limit !== null && limit > 0 && (
                <div
                  role="meter"
                  aria-labelledby={id}
                  aria-describedby={[full && `${id}-full`, r.note && `${id}-note`].filter(Boolean).join(" ") || undefined}
                  aria-valuemin={0}
                  aria-valuemax={limit}
                  aria-valuenow={Math.min(r.used, limit)}
                  aria-valuetext={format(t.of, { used: r.show(r.used), limit: r.show(limit) })}
                  className="h-2 w-full overflow-hidden rounded-full bg-border"
                >
                  <div
                    className={`h-full rounded-full ${full ? "bg-danger" : "bg-accent"}`}
                    style={{ width: `${Math.min(100, (r.used / limit) * 100)}%` }}
                  />
                </div>
              )}
              {full && (
                <p id={`${id}-full`} className="text-xs font-medium text-danger">
                  {t.full}
                </p>
              )}
              {r.note && (
                <p id={`${id}-note`} className="text-xs text-muted">
                  {r.note}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <PlanLink label={t.seePricing} path="/pricing" />
      {/* The subscription rules Polar applies (backend PLAN item 69): bigger plans at once, smaller
          ones at the next renewal, a cancelled plan to the end of the paid period. */}
      <section aria-labelledby={`${uid}-rules`} className="flex flex-col gap-2 border-t border-border pt-4">
        <h3 id={`${uid}-rules`} className="text-sm font-semibold">
          {t.rules.title}
        </h3>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-pretty text-muted">
          <li>{t.rules.upgrade}</li>
          <li>{t.rules.downgrade}</li>
          <li>{t.rules.cancel}</li>
          <li>{t.rules.limits}</li>
        </ul>
      </section>
    </section>
  );
}

/**
 * Bytes as KB, MB or GB, 1024-based (what the upload limits say: "1 MB" is 1 MiB), in the page's
 * number format. A small non-zero amount stays visible instead of rounding to "0 MB".
 */
export function formatBytes(n: number, locale: Locale): string {
  const kb = 1024;
  const mb = kb ** 2;
  const gb = kb ** 3;
  const fmt = (v: number, unit: "gigabyte" | "megabyte" | "kilobyte") =>
    new Intl.NumberFormat(locale, { style: "unit", unit, maximumFractionDigits: v < 9.95 ? 1 : 0 }).format(v);
  if (n <= 0) return fmt(0, "megabyte");
  if (n >= gb) return fmt(n / gb, "gigabyte");
  if (n >= mb) return fmt(n / mb, "megabyte");
  return fmt(Math.max(n / kb, 0.1), "kilobyte");
}
