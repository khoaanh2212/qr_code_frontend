"use client";

import { RotateCw, Webhook as WebhookIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { FormAlert } from "@/components/form/form-bits";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CopyButton } from "@/components/ui/copy-button";
import { TextField } from "@/components/ui/text-field";
import { redirectToLogin } from "@/features/auth/require-session";
import { format, type Locale } from "@/i18n/config";
import { ApiError } from "@/lib/api";
import type { Webhook } from "@/lib/api/types";
import { formatRelative } from "@/lib/format/time";
import { SavedNote, Section } from "./section";
import { createWebhook, deleteWebhook, listWebhooks, testWebhook, webhookError, type WebhookMessages } from "./webhooks-api";

type State = { kind: "loading" } | { kind: "ready"; hooks: Webhook[] } | { kind: "no-plan" } | { kind: "error" };

/**
 * The webhooks of a workspace whose plan includes the API (backend PLAN item 70): add an
 * endpoint (its signing secret shown once), see its last delivery, send a test, delete it.
 */
export function Webhooks({ t, locale, wid }: { t: WebhookMessages; locale: Locale; wid: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const abort = new AbortController();
    listWebhooks(wid, abort.signal)
      .then(({ webhooks }) => !abort.signal.aborted && setState({ kind: "ready", hooks: webhooks }))
      .catch((err: unknown) => {
        if (abort.signal.aborted) return;
        if (err instanceof ApiError && err.status === 401) return redirectToLogin();
        // The plan lost its API access after the keys were listed: retrying cannot help.
        if (err instanceof ApiError && err.code === "webhooks_not_in_plan") return setState({ kind: "no-plan" });
        setState({ kind: "error" });
      });
    return () => abort.abort();
  }, [wid, attempt]);

  if (state.kind === "loading") {
    return (
      <Section title={t.title} description={t.intro}>
        <div role="status" aria-busy="true" aria-label={t.title} className="h-16 animate-pulse rounded-lg bg-foreground/5" />
      </Section>
    );
  }
  if (state.kind === "no-plan") {
    return (
      <Section title={t.title} description={t.intro}>
        <p className="text-sm text-pretty">{t.errors.notInPlan}</p>
      </Section>
    );
  }
  if (state.kind === "error") {
    return (
      <Section title={t.title} description={t.intro}>
        <div role="alert" className="flex flex-col items-start gap-3 text-sm">
          <p className="font-medium text-danger">{t.loadFailed}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setState({ kind: "loading" });
              setAttempt((n) => n + 1);
            }}
          >
            <RotateCw aria-hidden="true" className="size-4" />
            {t.retry}
          </Button>
        </div>
      </Section>
    );
  }

  // Functional updates: a request that ends late changes the list as it is then.
  const setHooks = (next: (hooks: Webhook[]) => Webhook[]) =>
    setState((prev) => (prev.kind === "ready" ? { ...prev, hooks: next(prev.hooks) } : prev));
  return (
    <Section title={t.title} description={t.intro}>
      <WebhookCreate t={t} wid={wid} onCreated={(hook) => setHooks((hooks) => [hook, ...hooks.filter((h) => h.id !== hook.id)])} />
      <WebhookList t={t} locale={locale} wid={wid} hooks={state.hooks} setHooks={setHooks} />
    </Section>
  );
}

/** Adds an endpoint, then shows its signing secret once. */
function WebhookCreate({ t, wid, onCreated }: { t: WebhookMessages; wid: string; onCreated: (hook: Webhook) => void }) {
  const urlRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [problem, setProblem] = useState<string>();
  const [alert, setAlert] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const trimmed = url.trim();
    if (!/^https:\/\//i.test(trimmed) || trimmed.length > 2048) {
      setProblem(t.errors.url);
      return urlRef.current?.focus();
    }
    setProblem(undefined);
    setAlert(undefined);
    setBusy(true);
    try {
      const { webhook, secret: plain } = await createWebhook(wid, trimmed);
      onCreated(webhook);
      setUrl("");
      setSecret(plain);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      if (err instanceof ApiError && err.code === "validation_error" && err.field === "url") setProblem(webhookError(err, t));
      else setAlert(webhookError(err, t));
      urlRef.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  if (secret) {
    return (
      <NewSecret
        t={t}
        secret={secret}
        onDone={() => {
          setSecret(null);
          requestAnimationFrame(() => urlRef.current?.focus());
        }}
      />
    );
  }
  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
      <TextField
        ref={urlRef}
        type="url"
        inputMode="url"
        label={t.url}
        help={t.urlHelp}
        placeholder={t.urlPlaceholder}
        maxLength={2048}
        autoComplete="off"
        spellCheck={false}
        value={url}
        error={problem}
        onChange={(e) => setUrl(e.target.value)}
      />
      <div>
        <Button type="submit" busy={busy}>
          {t.add}
        </Button>
      </div>
      <FormAlert message={alert} />
    </form>
  );
}

/** The signing secret, once: copy it, read how to check a signature, then confirm. */
function NewSecret({ t, secret, onDone }: { t: WebhookMessages; secret: string; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // The form that had focus is gone: the panel takes it, and screen readers start here.
  useEffect(() => ref.current?.focus(), []);
  return (
    <div ref={ref} tabIndex={-1} role="group" aria-labelledby={titleId} className="flex flex-col gap-4 rounded-lg border border-accent/40 bg-surface p-4 outline-none">
      <h3 id={titleId} className="text-sm font-semibold">
        {t.secretTitle}
      </h3>
      <div className="flex items-center gap-2 rounded-md border border-border bg-background p-2">
        <code className="min-w-0 flex-1 font-mono text-sm break-all select-all">{secret}</code>
        <CopyButton value={secret} label={t.copy} copiedLabel={t.copied} failedLabel={t.copyFailed} />
      </div>
      <p className="text-sm text-pretty">{t.secretWarning}</p>
      <p className="text-sm text-pretty text-muted">{t.verifyHelp}</p>
      <div>
        <Button variant="secondary" onClick={onDone}>
          {t.done}
        </Button>
      </div>
    </div>
  );
}

/** The endpoints with their state and last attempt; each can be tested or deleted. */
function WebhookList({
  t,
  locale,
  wid,
  hooks,
  setHooks,
}: {
  t: WebhookMessages;
  locale: Locale;
  wid: string;
  hooks: Webhook[];
  setHooks: (next: (hooks: Webhook[]) => Webhook[]) => void;
}) {
  const [deleting, setDeleting] = useState<Webhook | null>(null);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [alert, setAlert] = useState<string>();
  // Stays rendered whether the list or its empty line shows: focus lands here after a delete.
  const regionRef = useRef<HTMLDivElement>(null);
  const drop = (id: string) => setHooks((list) => list.filter((h) => h.id !== id));

  async function sendTest(hook: Webhook) {
    if (testing) return;
    setTesting(hook.id);
    setNotice(undefined);
    setAlert(undefined);
    try {
      await testWebhook(wid, hook.id);
      setNotice(format(t.testSent, { url: hook.url }));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      if (err instanceof ApiError && err.status === 404) {
        drop(hook.id);
        // Its Test button had focus and is gone.
        requestAnimationFrame(() => regionRef.current?.focus());
      } else if (err instanceof ApiError && err.code === "webhook_disabled") {
        setHooks((list) => list.map((h) => (h.id === hook.id ? { ...h, enabled: false } : h)));
      }
      setAlert(webhookError(err, t));
    } finally {
      setTesting(null);
    }
  }

  async function confirmDelete() {
    if (!deleting || busy) return;
    const target = deleting;
    setBusy(true);
    setDialogError(undefined);
    setNotice(undefined);
    setAlert(undefined);
    try {
      await deleteWebhook(wid, target.id);
      drop(target.id);
      setNotice(format(t.deleted, { url: target.url }));
      setDeleting(null);
      requestAnimationFrame(() => regionRef.current?.focus());
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      if (err instanceof ApiError && err.status === 404) {
        drop(target.id);
        setDeleting(null);
        setAlert(webhookError(err, t));
        requestAnimationFrame(() => regionRef.current?.focus());
      } else setDialogError(webhookError(err, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div ref={regionRef} tabIndex={-1} className="outline-none">
        {hooks.length === 0 ? (
          <p className="text-sm text-muted">{t.empty}</p>
        ) : (
          <ul aria-label={t.listTitle} className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
            {hooks.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
                <WebhookIcon aria-hidden="true" className="size-5 shrink-0 text-muted" strokeWidth={1.75} />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-medium">
                    <span className="font-mono break-all">{h.url}</span>
                    <span className={`text-xs font-normal ${h.enabled ? "text-muted" : "text-danger"}`}>{h.enabled ? t.enabled : t.disabled}</span>
                  </p>
                  <p className="text-xs text-muted">{lastAttempt(h, t, locale)}</p>
                  {h.enabled && h.consecutive_failures > 0 && (
                    <p className="text-xs text-danger">{format(t.failures, { count: h.consecutive_failures })}</p>
                  )}
                  {!h.enabled && <p className="text-xs text-pretty text-muted">{t.disabledHelp}</p>}
                </div>
                <div className="flex gap-2">
                  {h.enabled && (
                    <Button variant="secondary" busy={testing === h.id} aria-label={format(t.testFor, { url: h.url })} onClick={() => void sendTest(h)}>
                      {t.test}
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    aria-label={format(t.deleteFor, { url: h.url })}
                    onClick={() => {
                      setDialogError(undefined);
                      setDeleting(h);
                    }}
                  >
                    {t.delete}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <SavedNote message={notice} />
      <FormAlert message={alert} />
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
        <p className="font-mono break-all">{deleting?.url}</p>
        <p>{t.deleteBody}</p>
      </ConfirmDialog>
    </>
  );
}

/** "Last delivery 5 minutes ago: HTTP 200", "…: no answer", or none yet. */
function lastAttempt(h: Webhook, t: WebhookMessages, locale: Locale): string {
  if (!h.last_attempt_at) return t.neverSent;
  const result = h.last_status ? format(t.httpStatus, { status: h.last_status }) : t.noAnswer;
  return format(t.lastAttempt, { when: formatRelative(h.last_attempt_at, locale), result });
}
