"use client";

import { ExternalLink } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { redirectToLogin } from "@/features/auth/require-session";
import { format, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { ApiError, publicApi, sessionApi } from "@/lib/api";
import type { Order, OrderStatus, PlanOffer, Subscription } from "@/lib/api/types";

type T = Messages["account"]["billing"];
type Names = Messages["account"]["plan"]["names"];
type Period = "month" | "year";

/** How often an open order is checked while its QR code is on screen. */
const POLL_MS = 5000;
/** An order is payable for 30 minutes (backend PLAN item 62) when the API does not say. */
const ORDER_LIFETIME_MS = 30 * 60 * 1000;
/** The longest delay setTimeout takes (about 24.8 days). */
const MAX_TIMER_MS = 2 ** 31 - 1;
const PAID_PLANS = ["starter", "advanced", "professional"] as const;

/** The payOS page an order sends the buyer to: only payOS's own https pages are linked. */
export function safeCheckoutUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    const host = u.hostname;
    if (u.protocol !== "https:" || u.username || u.password) return null;
    return host === "payos.vn" || host.endsWith(".payos.vn") ? u.href : null;
  } catch {
    return null;
  }
}

/** A date the API sent, or null when it cannot be read (never a RangeError while rendering). */
function safeDate(iso: string | null | undefined): number | null {
  if (typeof iso !== "string") return null;
  const at = Date.parse(iso);
  return Number.isNaN(at) ? null : at;
}

const price = (v: unknown) => v === null || (typeof v === "number" && Number.isFinite(v) && v > 0);

/** A plan as GET /v1/plans sends it; anything else is left out. */
function isPlan(v: unknown): v is PlanOffer {
  const p = v as PlanOffer;
  return typeof v === "object" && v !== null && typeof p.plan === "string" && price(p.price_month_vnd) && price(p.price_year_vnd);
}

/** An order as the API sends it; anything else is left out. */
export function isOrder(v: unknown): v is Order {
  const o = v as Order;
  return (
    typeof v === "object" &&
    v !== null &&
    typeof o.id === "string" &&
    Number.isSafeInteger(o.order_code) &&
    typeof o.plan === "string" &&
    (o.period === "month" || o.period === "year") &&
    Number.isFinite(o.amount_vnd) &&
    typeof o.status === "string" &&
    safeDate(o.created_at) !== null
  );
}

function expiresAt(o: Order): number {
  return safeDate(o.expires_at) ?? (safeDate(o.created_at) ?? 0) + ORDER_LIFETIME_MS;
}

function periodsOf(p: PlanOffer | undefined): Period[] {
  if (!p) return [];
  return [...(p.price_year_vnd !== null ? (["year"] as const) : []), ...(p.price_month_vnd !== null ? (["month"] as const) : [])];
}

function priceOf(p: PlanOffer | undefined, period: Period): number | null {
  if (!p) return null;
  return period === "year" ? p.price_year_vnd : p.price_month_vnd;
}

function refusal(err: unknown, t: T): string {
  if (!(err instanceof ApiError)) return t.failed;
  if (err.status === 503) return t.unavailable;
  if (err.status === 403) return t.notAdmin;
  if (err.code === "plan_change_unavailable") return t.planChange;
  if (err.code === "too_many_open_orders") return t.tooMany;
  return t.failed;
}

type Outcome =
  /** before: the paid-until date the page showed when the payment arrived. */
  | { kind: "paid"; order: Order; before: string | null }
  | { kind: "review" }
  | { kind: "expired" }
  | { kind: "cancelled" }
  | { kind: "failed" };

/**
 * Buying or renewing a prepaid plan (backend PLAN items 62, 63): pick a plan and period (the
 * pricing page preselects them through ?buy= and ?period=), get a VietQR code from payOS, pay it
 * from a banking app. The order is checked every few seconds while its code is on screen; payOS
 * sends the buyer back with ?payment=done or ?payment=cancelled. Nothing renews by itself.
 */
export function Checkout({
  t,
  names,
  locale,
  workspaceId,
  currentPlan,
  subscription,
  onPaid,
}: {
  t: T;
  names: Names;
  locale: Locale;
  workspaceId: string;
  currentPlan: string;
  subscription: Subscription | null | undefined;
  onPaid: () => void;
}) {
  const uid = useId();
  const params = useSearchParams();
  const wanted = params?.get("buy") ?? "";
  const wantedPeriod = params?.get("period") ?? "";
  const returnedCode = Number(params?.get("order") ?? "");

  const [plans, setPlans] = useState<PlanOffer[] | null>(null);
  const [plan, setPlan] = useState<string>("");
  const [period, setPeriod] = useState<Period>("year");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Order | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  // The drawn code belongs to one payload: another order never shows the previous image.
  const [qr, setQr] = useState<{ payload: string; url: string | null } | null>(null);
  // Back from payOS: shown until the buyer starts another payment or the order settles.
  const [returned, setReturned] = useState(() => params?.get("payment") ?? null);

  const money = (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "VND" }).format(n);
  const day = (iso: string | null | undefined) => {
    const at = safeDate(iso);
    return at === null ? "–" : new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(at);
  };
  const time = (ms: number) => new Intl.DateTimeFormat(locale, { timeStyle: "short" }).format(new Date(ms));
  const planName = (p: string) => (Object.hasOwn(names, p) ? names[p as keyof Names] : p);

  // The plans on sale, with the pricing page's choice when it is one.
  useEffect(() => {
    const abort = new AbortController();
    publicApi
      .request<{ plans?: PlanOffer[] }>("/v1/plans", { signal: abort.signal })
      .then((body) => {
        if (abort.signal.aborted) return;
        const list = Array.isArray(body.plans) ? body.plans : [];
        const sold = list.filter(isPlan).filter((p) => (PAID_PLANS as readonly string[]).includes(p.plan) && periodsOf(p).length > 0);
        setPlans(sold);
        const pick = sold.find((p) => p.plan === wanted) ?? sold.find((p) => p.plan === currentPlan) ?? sold.find((p) => p.plan === "advanced") ?? sold[0];
        if (!pick) return;
        setPlan(pick.plan);
        const ps = periodsOf(pick);
        setPeriod(ps.find((p) => p === wantedPeriod) ?? ps[0]);
      })
      .catch(() => {
        if (!abort.signal.aborted) setPlans([]);
      });
    return () => abort.abort();
    // The URL's choice is read once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The workspace's orders; null when they cannot be read (members cannot see payments).
  const fetchOrders = useCallback(
    async (signal?: AbortSignal): Promise<Order[] | null> => {
      try {
        const body = await sessionApi.request<{ orders?: Order[] }>(`/v1/workspaces/${encodeURIComponent(workspaceId)}/orders`, { signal });
        return Array.isArray(body.orders) ? body.orders.filter(isOrder) : [];
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) redirectToLogin();
        return null;
      }
    },
    [workspaceId],
  );

  // The subscription on screen, for the paid message (read when a payment arrives).
  const subscriptionRef = useRef(subscription);
  useEffect(() => {
    subscriptionRef.current = subscription;
  });

  // What an order's status means for the code on screen; false while it is still payable.
  const settle = useCallback(
    (o: Order | undefined): boolean => {
      if (!o || o.status === "pending") return false;
      setOpen(null);
      setReturned(null);
      if (o.status === "paid") {
        setOutcome({ kind: "paid", order: o, before: subscriptionRef.current?.paid_until ?? null });
        // The new plan, limits and paid-until date.
        onPaid();
      } else if (o.status === "needs_review") {
        setOutcome({ kind: "review" });
      } else if (o.status === "cancelled") {
        setOutcome({ kind: "cancelled" });
      } else {
        setOutcome({ kind: "failed" });
      }
      return true;
    },
    [onPaid],
  );

  // The payment history; back from payOS, the order the buyer paid is watched again.
  useEffect(() => {
    const abort = new AbortController();
    void fetchOrders(abort.signal).then((list) => {
      if (abort.signal.aborted) return;
      setOrders(list);
      if (!list || returned !== "done" || !Number.isSafeInteger(returnedCode)) return;
      const back = list.find((o) => o.order_code === returnedCode);
      if (!back) setReturned(null);
      else if (!settle(back) && expiresAt(back) > Date.now()) setOpen((cur) => cur ?? back);
    });
    return () => abort.abort();
    // Once, when the page opens: later changes come from polling.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchOrders]);

  // The open order's QR code, drawn by the API from payOS's VietQR payload.
  const payload = open?.qr_code;
  useEffect(() => {
    if (!payload) return;
    const abort = new AbortController();
    let url: string | null = null;
    publicApi
      .requestBlob("/v1/qr/render", { method: "POST", body: { type: "text", data: { text: payload }, format: "png", size: 480, ecc: "M" }, signal: abort.signal })
      .then((blob) => {
        if (abort.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setQr({ payload, url });
      })
      .catch(() => {
        // Said on screen; the payOS page still works.
        if (!abort.signal.aborted) setQr({ payload, url: null });
      });
    return () => {
      abort.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [payload]);

  // While a code is on screen: check the order every few seconds (one request at a time), at
  // once when the buyer comes back from the banking app, and drop the code when it expires.
  const openCode = open?.order_code;
  const openExpiry = open ? expiresAt(open) : 0;
  useEffect(() => {
    if (openCode === undefined) return;
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let running = false;
    let done = false;
    const tick = async () => {
      if (running || done) return;
      running = true;
      clearTimeout(timer);
      const list = await fetchOrders(abort.signal);
      running = false;
      if (abort.signal.aborted || done) return;
      if (list) setOrders(list);
      // A failed check is not an answer: the order stays open.
      if (list && settle(list.find((x) => x.order_code === openCode))) {
        done = true;
        return;
      }
      timer = setTimeout(() => void tick(), POLL_MS);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void tick();
    };
    // At expiry, one last check: a transfer that arrived during a failed check still counts.
    const expiry = setTimeout(() => {
      void (async () => {
        done = true;
        clearTimeout(timer);
        const list = await fetchOrders(abort.signal);
        if (abort.signal.aborted) return;
        if (list) setOrders(list);
        if (list && settle(list.find((x) => x.order_code === openCode))) return;
        setOpen(null);
        setOutcome({ kind: "expired" });
      })();
      // Timers take 32-bit delays: a longer one would fire at once.
    }, Math.min(MAX_TIMER_MS, Math.max(0, openExpiry - Date.now())));
    timer = setTimeout(() => void tick(), POLL_MS);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      done = true;
      abort.abort();
      clearTimeout(timer);
      clearTimeout(expiry);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [openCode, openExpiry, fetchOrders, settle]);

  async function pay() {
    if (busy || !plan || open) return;
    setBusy(true);
    setError(null);
    setOutcome(null);
    setReturned(null);
    try {
      const body = await sessionApi.request<{ order?: unknown }>(`/v1/workspaces/${encodeURIComponent(workspaceId)}/orders`, {
        method: "POST",
        // payOS sends the buyer back to the page in this language.
        body: { plan, period, locale },
      });
      const order = body.order;
      if (!isOrder(order)) throw new Error("unreadable order");
      if (expiresAt(order) <= Date.now()) setOutcome({ kind: "expired" });
      else setOpen(order);
      // Into the history at once; polling brings later changes.
      setOrders((list) => (list ? [order, ...list.filter((o) => o.order_code !== order.order_code)] : list));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      setError(refusal(err, t));
    } finally {
      setBusy(false);
    }
  }

  const offer = plans?.find((p) => p.plan === plan);
  const periods = periodsOf(offer);
  const price = priceOf(offer, period);
  const link = safeCheckoutUrl(open?.checkout_url);
  const drawn = qr && open && qr.payload === open.qr_code ? qr : null;
  const qrFailed = Boolean(open && (!open.qr_code || (drawn && drawn.url === null)));
  // The paid-until date once the workspace has been read again after this payment: before
  // that, the old subscription would state the wrong date.
  const paidUntil =
    outcome?.kind === "paid" && subscription && subscription.plan === outcome.order.plan && subscription.paid_until !== outcome.before
      ? subscription.paid_until
      : null;

  return (
    <section aria-labelledby={`${uid}-title`} className="flex max-w-2xl flex-col gap-5 border-t border-border pt-8">
      <div className="flex flex-col gap-1">
        <h2 id={`${uid}-title`} className="text-lg font-semibold">
          {t.title}
        </h2>
        {subscription && <p className="text-sm text-muted">{format(t.paidUntil, { date: day(subscription.paid_until) })}</p>}
      </div>

      {plans && plans.length > 0 && !open && (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void pay();
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-plan`} className="text-sm font-medium">
              {t.plan}
            </label>
            <select
              id={`${uid}-plan`}
              value={plan}
              onChange={(e) => {
                setPlan(e.target.value);
                const ps = periodsOf(plans.find((p) => p.plan === e.target.value));
                if (!ps.includes(period)) setPeriod(ps[0]);
              }}
              className="min-h-11 w-full max-w-xs rounded-md border border-control bg-surface px-3 text-sm"
            >
              {plans.map((p) => (
                <option key={p.plan} value={p.plan}>
                  {planName(p.plan)}
                </option>
              ))}
            </select>
          </div>

          {periods.length > 1 ? (
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-sm font-medium">{t.period}</legend>
              <div className="flex flex-wrap gap-4">
                {periods.map((p) => (
                  <label key={p} className="flex min-h-11 items-center gap-2 text-sm">
                    <input type="radio" name={`${uid}-period`} value={p} checked={period === p} onChange={() => setPeriod(p)} className="size-4 accent-accent" />
                    {p === "year" ? t.year : t.month}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <p className="text-sm text-muted">
              {t.period}: {periods[0] === "year" ? t.yearOnly : t.month}
            </p>
          )}

          {price !== null && (
            <p className="flex flex-col gap-0.5">
              <span className="text-sm text-muted">
                {planName(plan)} · {period === "year" ? t.year : t.month}
              </span>
              <span className="text-2xl font-semibold tracking-tight tabular-nums">{money(price)}</span>
            </p>
          )}

          <button
            type="submit"
            aria-disabled={busy || undefined}
            className="inline-flex min-h-12 w-fit items-center justify-center rounded-md bg-accent px-5 font-semibold text-accent-foreground transition-opacity duration-150 hover:bg-accent-strong aria-disabled:cursor-wait aria-disabled:opacity-60"
          >
            {busy ? t.paying : t.pay}
          </button>
        </form>
      )}

      {open && (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-border bg-surface p-5">
          {drawn?.url && (
            // A blob: URL of the API's own render: next/image has nothing to optimize.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={drawn.url} alt={t.qrAlt} width={240} height={240} className="size-60 rounded-md bg-white p-2" />
          )}
          {qrFailed ? (
            <p role="alert" className="text-sm font-medium">
              {t.qrFailed}
            </p>
          ) : (
            <p className="text-sm text-pretty">{format(t.scan, { amount: money(open.amount_vnd), time: time(expiresAt(open)) })}</p>
          )}
          {link && (
            <a
              href={link}
              // A new tab: this page keeps watching the order.
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 font-medium text-accent underline-offset-4 hover:underline"
            >
              {t.openPayOS}
              <ExternalLink aria-hidden="true" className="size-4" />
            </a>
          )}
          <p role="status" className="text-sm text-muted">
            {t.waiting}
          </p>
          <button
            type="button"
            onClick={() => setOpen(null)}
            className="inline-flex min-h-11 items-center rounded-md border border-control bg-surface px-3 text-sm font-medium hover:bg-foreground/5"
          >
            {t.startOver}
          </button>
        </div>
      )}
      {/* Mounted before anything is said in it, so screen readers announce what appears. */}
      <div role="status" className="empty:hidden">
        {outcome?.kind === "paid" && (
          <p className="rounded-md border border-accent bg-accent/10 p-3 text-sm font-medium">
            {paidUntil ? format(t.paid, { plan: planName(outcome.order.plan), date: day(paidUntil) }) : t.paidShort}
          </p>
        )}
        {outcome?.kind === "review" && <p className="rounded-md border border-border bg-surface p-3 text-sm">{t.review}</p>}
        {outcome?.kind === "cancelled" && <p className="rounded-md border border-border bg-surface p-3 text-sm">{t.cancelled}</p>}
        {outcome?.kind === "expired" && <p className="rounded-md border border-border bg-surface p-3 text-sm">{t.expired}</p>}
        {returned === "cancelled" && <p className="rounded-md border border-border bg-surface p-3 text-sm">{t.cancelled}</p>}
        {returned === "done" && !outcome && !open && (
          <p className="rounded-md border border-border bg-surface p-3 text-sm">{t.returned}</p>
        )}
      </div>
      <div role="alert" className="empty:hidden">
        {error && <p className="text-sm font-medium text-danger">{error}</p>}
        {outcome?.kind === "failed" && <p className="text-sm font-medium text-danger">{t.orderFailed}</p>}
      </div>

      {orders && (
        <div className="flex flex-col gap-2">
          <h3 id={`${uid}-history`} className="text-base font-semibold">
            {t.historyTitle}
          </h3>
          {orders.length === 0 ? (
            <p className="text-sm text-muted">{t.historyEmpty}</p>
          ) : (
            <div className="overflow-x-auto">
              <table aria-labelledby={`${uid}-history`} className="w-full text-left text-sm">
                <thead className="text-muted">
                  <tr className="border-b border-border">
                    <th scope="col" className="py-2 pr-4 font-medium">{t.cols.code}</th>
                    <th scope="col" className="py-2 pr-4 font-medium">{t.cols.plan}</th>
                    <th scope="col" className="py-2 pr-4 font-medium">{t.cols.amount}</th>
                    <th scope="col" className="py-2 pr-4 font-medium">{t.cols.status}</th>
                    <th scope="col" className="py-2 font-medium">{t.cols.date}</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} className="border-b border-border last:border-0">
                      <td className="py-2 pr-4 font-mono tabular-nums">{o.order_code}</td>
                      <td className="py-2 pr-4">
                        {planName(o.plan)} · {o.period === "year" ? t.year : t.month}
                      </td>
                      <td className="py-2 pr-4 tabular-nums">{money(o.amount_vnd)}</td>
                      <td className="py-2 pr-4">{Object.hasOwn(t.statuses, o.status) ? t.statuses[o.status as OrderStatus] : o.status}</td>
                      <td className="py-2 tabular-nums">{day(o.paid_at ?? o.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
