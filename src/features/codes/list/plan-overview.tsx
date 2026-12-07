"use client";

import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { format, localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { sessionApi } from "@/lib/api";
import type { WorkspaceDetail } from "@/lib/api/types";

type T = Messages["codes"]["list"]["overview"];
type W = Messages["codes"]["list"]["weekly"];
type Names = Messages["account"]["plan"]["names"];

const DAY = 24 * 60 * 60 * 1000;
const LIVE = new Set(["active", "trialing", "past_due"]);

/** A workspace's plan and usage as read at `at` (ms): renewal days are counted from then. */
export interface PlanSnapshot {
  ws: WorkspaceDetail;
  at: number;
}

/**
 * Reads the workspace for the plan overview once for the whole list (the column and the phone
 * drawer share it), again when `version` changes (the list's codes changed), and never shows
 * another workspace's numbers after a switch. A failed read shows nothing: the list matters more.
 */
export function usePlanSnapshot(workspaceId: string | undefined, version: number): PlanSnapshot | null {
  const [loaded, setLoaded] = useState<PlanSnapshot | null>(null);
  useEffect(() => {
    if (!workspaceId) return;
    const abort = new AbortController();
    sessionApi
      .request<{ workspace: WorkspaceDetail }>(`/v1/workspaces/${encodeURIComponent(workspaceId)}`, { signal: abort.signal })
      .then(({ workspace }) => {
        if (!abort.signal.aborted) setLoaded({ ws: workspace, at: Date.now() });
      })
      .catch(() => undefined);
    return () => abort.abort();
  }, [workspaceId, version]);
  return loaded && loaded.ws.id === workspaceId ? loaded : null;
}

/** A plan's period in ms, for the bar of time left; none when the period is unknown. */
const PERIOD: Record<string, number> = { month: 30.44 * DAY, year: 365.25 * DAY };

/** "3 days", "12 months": months once the date is more than six weeks away. */
function duration(locale: Locale, ms: number): string {
  const days = Math.ceil(ms / DAY);
  const [value, unit] = days > 45 ? [Math.round(days / 30.44), "month"] : [days, "day"];
  return new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "long" }).format(value);
}

/** The bar and the warning turn amber this close to the end, and whenever a cancelled plan ends. */
const WARN_DAYS = 7;

/**
 * The workspace's plan at a glance, at the foot of the codes list's folder column (after
 * qr-code-generator.com's "Overview"): codes and this month's scans against the plan, when a paid
 * plan renews or ends, and the way to upgrade or manage it.
 */
export function PlanOverview({ t, names, locale, snapshot }: { t: T; names: Names; locale: Locale; snapshot: PlanSnapshot }) {
  const id = useId();
  const { ws, at } = snapshot;
  const n = new Intl.NumberFormat(locale);
  const sub = ws.subscription && LIVE.has(ws.subscription.status) ? ws.subscription : null;
  const planName = Object.hasOwn(names, ws.plan) ? names[ws.plan as keyof Names] : ws.plan;
  const left = sub?.current_period_end ? Date.parse(sub.current_period_end) - at : NaN;
  // A date already past (a payment being retried) says nothing useful: no row.
  const renewal =
    sub && left > 0
      ? {
          label: sub.cancel_at_period_end ? t.ends : t.renews,
          value: duration(locale, left),
          warn: sub.cancel_at_period_end || left <= WARN_DAYS * DAY,
          share: sub.period && PERIOD[sub.period] ? Math.min(1, left / PERIOD[sub.period]) : null,
        }
      : null;
  const meters = [
    { key: "codes", label: t.codes, used: ws.usage.codes, limit: ws.limits.codes as number | null },
    { key: "scans", label: t.scans, used: ws.usage.scans_this_month, limit: ws.limits.scans_per_month },
  ];

  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 border-t border-border pt-4 text-sm">
      <h2 id={id} className="font-semibold">
        {t.title}
      </h2>
      {meters.map((m) => {
        // A limit of 0 (the free plan's codes) means the plan has none: say so rather than "1 of 0".
        const none = m.limit === 0;
        const value = m.limit === null ? t.unlimited : none ? t.paidOnly : format(t.of, { used: n.format(m.used), limit: n.format(m.limit) });
        return (
          <div key={m.key} className="flex flex-col gap-1">
            <div className="flex justify-between gap-2">
              <span>{m.label}</span>
              <span className="font-medium whitespace-nowrap tabular-nums">{value}</span>
            </div>
            {m.limit !== null && !none && (
              <div
                role="meter"
                aria-label={m.label}
                aria-valuemin={0}
                aria-valuemax={m.limit}
                aria-valuenow={Math.min(m.used, m.limit)}
                aria-valuetext={value}
                className="h-1.5 rounded-full bg-foreground/10"
              >
                <div className="h-1.5 rounded-full bg-accent" style={{ width: `${m.limit > 0 ? Math.min(100, (m.used / m.limit) * 100) : 0}%` }} />
              </div>
            )}
          </div>
        );
      })}
      <span className="font-medium">{planName}</span>
      {renewal && (
        <div className="flex flex-col gap-1">
          <div className="flex justify-between gap-2">
            <span>{renewal.label}</span>
            <span className="flex items-center gap-1 font-medium whitespace-nowrap tabular-nums">
              {renewal.warn && <TriangleAlert aria-hidden="true" className="size-4 shrink-0 text-warning" />}
              {renewal.value}
            </span>
          </div>
          {renewal.share !== null && (
            // Time left in the period: the same fact as the text beside it, drawn (never thinner
            // than a visible sliver, or a year's last days would not show).
            <div aria-hidden="true" className="h-1.5 rounded-full bg-foreground/10">
              <div className={`h-1.5 rounded-full ${renewal.warn ? "bg-caution" : "bg-accent"}`} style={{ width: `${Math.max(renewal.share * 100, 8)}%` }} />
            </div>
          )}
        </div>
      )}
      <Link
        href={localizePath(locale, ws.plan === "free" ? "/pricing" : "/app/account/plan")}
        className="inline-flex min-h-11 items-center justify-center rounded-md border border-accent px-3 font-semibold text-accent hover:bg-accent-soft"
      >
        {ws.plan === "free" ? t.upgrade : t.manage}
      </Link>
    </section>
  );
}

/**
 * This week's scans of all the workspace's codes, at the top of the folder column (the counterpart
 * of the overview at its foot, after qr-code-generator.com's "Weekly Scans"). Nothing from an API
 * that does not send the week yet.
 */
export function WeeklyScans({ t, locale, snapshot }: { t: W; locale: Locale; snapshot: PlanSnapshot }) {
  const id = useId();
  const { scans_this_week: scans, week_start: start } = snapshot.ws.usage;
  const day = Date.parse(`${start}T00:00:00Z`);
  if (scans === undefined || Number.isNaN(day)) return null;
  const since = new Intl.DateTimeFormat(locale, { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" }).format(day);
  return (
    <section aria-labelledby={id} className="flex flex-col gap-1 rounded-md border border-border p-3 text-sm">
      <h2 id={id} className="font-semibold">
        {t.title}
      </h2>
      <span className="text-2xl font-semibold tabular-nums">{new Intl.NumberFormat(locale).format(scans)}</span>
      <span className="text-muted">{format(t.since, { date: since })}</span>
    </section>
  );
}
