"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { pickWorkspace, readRememberedWorkspace } from "@/features/auth/workspaces";
import { localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { ApiError, sessionApi } from "@/lib/api";
import type { MeResponse, WorkspaceDetail } from "@/lib/api/types";
import { isSignedIn } from "@/lib/session-hint";

/** Why "Track scans" is locked: nobody is signed in, or the workspace can make no dynamic code. */
export type DynamicLock = "guest" | "upgrade";

/**
 * Whether the visitor may make a dynamic code from the generator: null while it may (or while that
 * is still unknown: a click then goes on as before and the app decides). The public page never
 * depends on the session; this reads it at runtime, like the design templates.
 */
export function useDynamicLock(): DynamicLock | null {
  const [lock, setLock] = useState<DynamicLock | null>(null);
  useEffect(() => {
    if (!isSignedIn()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLock("guest");
      return;
    }
    const abort = new AbortController();
    (async () => {
      const me = await sessionApi.request<MeResponse>("/v1/me", { signal: abort.signal });
      // The workspace "New code" would use: the switcher's choice, else the account's own.
      const ws = pickWorkspace(me.workspaces ?? [], readRememberedWorkspace());
      if (!ws || ws.role === "viewer") return "upgrade";
      const { workspace } = await sessionApi.request<{ workspace: WorkspaceDetail }>(`/v1/workspaces/${encodeURIComponent(ws.id)}`, {
        signal: abort.signal,
      });
      const limit = workspace.limits.codes;
      return limit === null || workspace.usage.codes < limit ? null : "upgrade";
    })()
      .then((next) => {
        if (!abort.signal.aborted) setLock(next);
      })
      .catch((err: unknown) => {
        // A stale "signed in" hint: the session is gone. Anything else leaves the switch open.
        if (!abort.signal.aborted && err instanceof ApiError && err.status === 401) setLock("guest");
      });
    return () => abort.abort();
  }, []);
  return lock;
}

/**
 * Opened by a click on the locked "Track scans" switch, after qr-code-generator.com: sign up (or
 * log in) to get dynamic codes, or upgrade when the account has none left. Both lead to the plan
 * page, where dynamic codes are bought. A modal on the native <dialog>: Escape and "Not now" close
 * it, and focus goes back to the switch (`onClose`).
 */
export function DynamicGate({
  lock,
  t,
  locale,
  onClose,
}: {
  lock: DynamicLock | null;
  t: Messages["generator"]["dynamicGate"];
  locale: Locale;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const textId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (lock && !dialog.open) dialog.showModal();
    else if (!lock && dialog.open) dialog.close();
  }, [lock]);
  const plan = localizePath(locale, "/app/account/plan");
  const back = encodeURIComponent(plan);
  const primary =
    "inline-flex min-h-11 items-center justify-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-strong";
  const secondary = "inline-flex min-h-11 items-center justify-center rounded-md border border-control px-4 text-sm font-medium hover:bg-foreground/5";
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={textId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (lock) onClose();
      }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg border border-border bg-surface p-0 text-foreground shadow-[0_8px_24px_rgb(0_0_0/0.12)] backdrop:bg-black/40"
    >
      {lock && (
        <div className="flex flex-col gap-4 p-6">
          <h2 id={titleId} className="text-lg font-semibold text-balance">
            {lock === "guest" ? t.guestTitle : t.upgradeTitle}
          </h2>
          <p id={textId} className="text-sm text-pretty text-muted">
            {lock === "guest" ? t.guestText : t.upgradeText}
          </p>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Button variant="secondary" onClick={onClose}>
              {t.later}
            </Button>
            {lock === "guest" ? (
              <>
                <Link href={`${localizePath(locale, "/login")}?return_to=${back}`} className={secondary}>
                  {t.login}
                </Link>
                <Link href={`${localizePath(locale, "/register")}?return_to=${back}`} className={primary}>
                  {t.signup}
                </Link>
              </>
            ) : (
              <Link href={plan} className={primary}>
                {t.plans}
              </Link>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
