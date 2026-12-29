"use client";

import { Download, Star, ThumbsDown, ThumbsUp } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FormAlert } from "@/components/form/form-bits";
import { SavedNote } from "@/features/account/section";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { redirectToLogin } from "@/features/auth/require-session";
import { format, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { ApiError, commonErrorMessage, toApiError } from "@/lib/api";
import type { Submission, SubmissionsPage } from "@/lib/api/types";
import { saveBlob } from "@/lib/browser/download";
import { formatRelative } from "@/lib/format/time";
import { codeSubmissions, deleteSubmission, exportSubmissions } from "../api";

type Summary = SubmissionsPage["summary"];

type State =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "ready"; summary: Summary; items: Submission[]; next: string | null };

/** How many answers the API puts in a CSV file, the newest (backend PLAN item 73c). */
const EXPORT_MAX = 10_000;

/** The page types whose visitors answer (backend PLAN item 26). */
export const ANSWERED_PAGES = new Set(["feedback", "rating"]);

/**
 * What visitors answered on a feedback or rating page (backend PLAN item 26b): the count, the
 * average and the spread of ratings, then the answers, newest first, a page at a time. Editors
 * may delete an answer for good. Comments, names and emails are visitors' own words and are only
 * ever text. A page that asks for `thumbs` (kept as 5 and 1) shows the share of likes instead,
 * unless it still holds ratings in between from an earlier style.
 */
export function SubmissionsSection({
  codes,
  locale,
  ws,
  codeId,
  shortCode,
  canEdit,
  thumbs = false,
  children,
}: {
  codes: Messages["codes"];
  locale: Locale;
  ws: string;
  codeId: string;
  shortCode: string;
  canEdit: boolean;
  thumbs?: boolean;
  /** Settings of the answers, under the heading. */
  children?: ReactNode;
}) {
  const t = codes.submissions;
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [more, setMore] = useState(false);
  const [alert, setAlert] = useState<string>();
  const [deleting, setDeleting] = useState<Submission | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string>();
  // Stays rendered whatever shows below it: focus lands here after a delete.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moreAbort = useRef<AbortController | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    codeSubmissions(ws, codeId, undefined, abort.signal)
      .then((p) => !abort.signal.aborted && setState({ kind: "ready", summary: p.summary, items: p.submissions, next: p.next_cursor }))
      .catch((err: unknown) => {
        if (abort.signal.aborted) return;
        if (err instanceof ApiError && err.status === 401) return redirectToLogin();
        setState({ kind: "error" });
      });
    return () => {
      abort.abort();
      moreAbort.current?.abort();
    };
  }, [ws, codeId, attempt]);

  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const count = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const likes = thumbs && state.kind === "ready" && state.summary.ratings.slice(1, 4).every((n) => n === 0);
  const thumb = (rating: number) => (rating === 5 ? t.like : t.dislike);
  const answer = (rating: number) => (likes ? thumb(rating) : format(t.rating, { rating }));

  async function loadMore() {
    if (state.kind !== "ready" || !state.next || more) return;
    setMore(true);
    setAlert(undefined);
    const abort = new AbortController();
    moreAbort.current = abort;
    try {
      const p = await codeSubmissions(ws, codeId, state.next, abort.signal);
      if (abort.signal.aborted) return;
      // The summary comes with the first page only: keep it. Answers already shown are not added twice.
      setState((prev) => {
        if (prev.kind !== "ready") return prev;
        const seen = new Set(prev.items.map((s) => s.id));
        return { ...prev, items: [...prev.items, ...p.submissions.filter((s) => !seen.has(s.id))], next: p.next_cursor };
      });
    } catch (err) {
      if (abort.signal.aborted) return;
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      setAlert(t.loadFailed);
    } finally {
      if (!abort.signal.aborted) setMore(false);
    }
  }

  async function download() {
    if (exporting) return;
    setExporting(true);
    setExportError(undefined);
    try {
      const file = await exportSubmissions(ws, codeId);
      // Always saved as CSV, whatever type the answer claimed.
      saveBlob(new Blob([file], { type: "text/csv;charset=utf-8" }), `submissions-${shortCode.replace(/[^\w-]/g, "")}.csv`);
    } catch (err) {
      const e = toApiError(err);
      if (e.status === 401) return redirectToLogin();
      setExportError(commonErrorMessage(e, codes.folders.errors) ?? codes.list.downloadFailed);
    } finally {
      setExporting(false);
    }
  }

  async function confirmDelete() {
    if (!deleting || busy) return;
    const target = deleting;
    setBusy(true);
    setDialogError(undefined);
    setNotice(undefined);
    try {
      await deleteSubmission(ws, codeId, target.id);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      // Gone already: drop it like a delete.
      if (!(err instanceof ApiError && err.status === 404)) {
        setDialogError(err instanceof ApiError && err.status === 403 ? t.forbidden : t.deleteFailed);
        setBusy(false);
        return;
      }
    }
    setState((prev) => (prev.kind === "ready" ? { ...prev, summary: without(prev.summary, target.rating), items: prev.items.filter((s) => s.id !== target.id) } : prev));
    setDeleting(null);
    setBusy(false);
    setNotice(t.deleted);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  return (
    <section aria-labelledby="answers-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 ref={headingRef} tabIndex={-1} id="answers-heading" className="text-xl font-semibold outline-none">
          {t.title}
        </h2>
        {state.kind === "ready" && state.summary.count > 0 && (
          <Button variant="secondary" busy={exporting} onClick={() => void download()}>
            <Download aria-hidden="true" className="size-4" />
            {codes.insights.downloadCsv}
          </Button>
        )}
      </div>
      {state.kind === "ready" && state.summary.count > EXPORT_MAX && (
        <p className="text-sm text-muted">{format(t.exportNewest, { count: count.format(EXPORT_MAX) })}</p>
      )}
      <FormAlert message={exportError} />
      {children}
      {state.kind === "loading" && <div role="status" aria-busy="true" aria-label={t.title} className="h-24 animate-pulse rounded-lg bg-foreground/5" />}
      {state.kind === "error" && (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm font-medium text-danger">{t.loadFailed}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setState({ kind: "loading" });
              setAttempt((n) => n + 1);
            }}
          >
            {t.retry}
          </Button>
        </div>
      )}
      {state.kind === "ready" && state.summary.count === 0 && (
        <div className="flex flex-col gap-1 rounded-lg border border-border bg-surface p-6">
          <p className="font-semibold">{t.emptyTitle}</p>
          <p className="text-sm text-pretty text-muted">{t.emptyIntro}</p>
        </div>
      )}
      {state.kind === "ready" && state.summary.count > 0 && (
        <div className="grid gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-5">
            <p className="flex items-baseline gap-2">
              <span className="text-3xl font-semibold tabular-nums">
                {likes ? percent.format(state.summary.ratings[4] / state.summary.count) : nf.format(state.summary.average)}
              </span>
              <span className="text-sm text-muted">{likes ? t.liked : "/ 5"}</span>
            </p>
            <p className="text-sm text-muted">{format(t.count, { count: count.format(state.summary.count) })}</p>
            <ul aria-label={t.spread} className="flex flex-col gap-1.5">
              {(likes ? [5, 1] : [5, 4, 3, 2, 1]).map((r) => {
                const Thumb = r === 5 ? ThumbsUp : ThumbsDown;
                const n = state.summary.ratings[r - 1] ?? 0;
                const pct = Math.round((n / state.summary.count) * 100);
                return (
                  <li key={r} className="grid grid-cols-[2.5rem_minmax(0,1fr)_2.5rem] items-center gap-2 text-sm tabular-nums">
                    <span aria-hidden="true" className="flex items-center gap-1">
                      {likes ? (
                        <Thumb className="size-4 text-muted" />
                      ) : (
                        <>
                          {r}
                          <Star className="size-3.5 text-muted" />
                        </>
                      )}
                    </span>
                    <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-foreground/10">
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                    </span>
                    <span className="text-right text-muted">
                      <span className="sr-only">{likes ? `${thumb(r)}: ${count.format(n)}` : format(t.ratingCount, { rating: r, count: count.format(n) })}</span>
                      <span aria-hidden="true">{count.format(n)}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="flex flex-col gap-3">
            <ul aria-label={t.listTitle} className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
              {state.items.map((s) => (
                <li key={s.id} className="flex flex-wrap items-start gap-x-3 gap-y-2 p-4">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="flex flex-wrap items-center gap-x-2 text-sm">
                      <span className="font-medium tabular-nums">{answer(s.rating)}</span>
                      {s.category && <span className="rounded-full bg-foreground/5 px-2 py-0.5 text-xs font-medium break-words">{s.category}</span>}
                      <span className="text-xs text-muted">{formatRelative(s.created_at, locale)}</span>
                    </p>
                    {s.comment ? (
                      <p className="text-sm text-pretty break-words whitespace-pre-line">{s.comment}</p>
                    ) : (
                      <p className="text-sm text-muted">{t.noComment}</p>
                    )}
                    {(s.name || s.email) && (
                      <p className="flex flex-wrap gap-x-2 text-sm break-all text-muted">
                        {s.name && <span>{s.name}</span>}
                        {s.email && (
                          <a href={`mailto:${s.email}`} className="text-accent underline-offset-4 hover:underline">
                            {s.email}
                          </a>
                        )}
                      </p>
                    )}
                  </div>
                  {canEdit && (
                    <Button
                      variant="secondary"
                      aria-label={format(t.deleteFor, { rating: answer(s.rating), when: formatRelative(s.created_at, locale) })}
                      onClick={() => {
                        setDialogError(undefined);
                        setDeleting(s);
                      }}
                    >
                      {t.delete}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            {state.next && (
              <div>
                <Button variant="secondary" busy={more} onClick={() => void loadMore()}>
                  {t.loadMore}
                </Button>
              </div>
            )}
            <FormAlert message={alert} />
          </div>
        </div>
      )}
      <SavedNote message={notice} />
      <ConfirmDialog
        open={deleting !== null}
        title={t.deleteTitle}
        confirmLabel={t.deleteConfirm}
        cancelLabel={t.cancel}
        busy={busy}
        error={dialogError}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleting(null)}
      >
        <p>{t.deleteBody}</p>
      </ConfirmDialog>
    </section>
  );
}

/** The summary once one answer with `rating` is gone, from the exact counts (the average may be rounded). */
export function without(s: Summary, rating: number): Summary {
  const ratings = s.ratings.map((n, i) => (i === rating - 1 ? Math.max(0, n - 1) : n)) as Summary["ratings"];
  const count = ratings.reduce((a, n) => a + n, 0);
  const average = count > 0 ? ratings.reduce((a, n, i) => a + n * (i + 1), 0) / count : 0;
  return { count, average, ratings };
}
