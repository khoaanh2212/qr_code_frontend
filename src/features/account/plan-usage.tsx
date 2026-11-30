"use client";

import { RotateCw } from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { Checkout } from "@/features/account/checkout";
import { PlanLink } from "@/features/account/plan-link";
import { useWorkspace, redirectToLogin } from "@/features/auth/require-session";
import { format, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { ApiError, sessionApi } from "@/lib/api";
import type { WorkspaceDetail } from "@/lib/api/types";

type T = Messages["account"]["plan"];
type Billing = Messages["account"]["billing"];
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

/** The plan and usage of the workspace the app works in (the switcher's choice). */
export function PlanUsage({ t, billing, locale }: { t: T; billing?: Billing; locale: Locale }) {
  const workspace = useWorkspace();
  if (!workspace) return null;
  // Keyed: another workspace starts from loading, never from the previous one's meters.
  return <PlanUsageView key={workspace.id} t={t} billing={billing} locale={locale} workspaceId={workspace.id} />;
}

/**
 * The plan's name and one meter per limit (backend PLAN items 60, 61): codes, scans this month,
 * file storage, templates, members. A full meter says what that means; scans never stop codes.
 */
export function PlanUsageView({ t, billing, locale, workspaceId }: { t: T; billing?: Billing; locale: Locale; workspaceId: string }) {
  const uid = useId();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State>({ kind: "loading" });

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
        // A refresh that fails (after a payment) keeps what is on screen.
        setState((s) => (s.kind === "ready" ? s : { kind: "error" }));
      });
    return () => abort.abort();
  }, [workspaceId, attempt]);
  // After a payment: the new plan and limits, read again without the loading state.
  const refresh = useCallback(() => setAttempt((n) => n + 1), []);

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

  const { plan, limits, usage, subscription } = state.workspace;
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

  return (
    <section aria-labelledby={`${uid}-title`} className="flex max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 id={`${uid}-title`} className="text-lg font-semibold">
          {t.title}
        </h2>
        <p className="text-sm">{format(t.current, { plan: planName })}</p>
      </div>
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
                  fill is Signal Teal; an enforced limit reached turns it to the danger colour. A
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
      {billing && (
        <Checkout
          t={billing}
          names={t.names}
          locale={locale}
          workspaceId={workspaceId}
          currentPlan={plan}
          subscription={subscription}
          onPaid={refresh}
        />
      )}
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
