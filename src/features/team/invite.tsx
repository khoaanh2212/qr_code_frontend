"use client";

import { RotateCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { FormAlert, Notice, TextLink } from "@/components/form/form-bits";
import { Button } from "@/components/ui/button";
import { logout } from "@/features/auth/api";
import { useFragmentToken } from "@/features/auth/fragment-token";
import { forgetPendingInvite, keepPendingInvite, readPendingInvite } from "@/features/auth/pending-invite";
import { redirectToLogin } from "@/features/auth/require-session";
import { rememberWorkspace } from "@/features/auth/workspaces";
import { format, localizePath, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { ApiError } from "@/lib/api";
import { clearSignedIn } from "@/lib/session-hint";
import { formatDate } from "@/lib/format/time";
import { acceptInvite, previewInvite, type InvitePreview } from "./api";

type Phase =
  | { kind: "loading" }
  | { kind: "ready"; invite: InvitePreview }
  | { kind: "invalid" }
  | { kind: "mismatch" }
  | { kind: "failed" };

/**
 * The `/invite` page (backend PLAN item 66b): the link from the invitation email carries
 * `#token=…`. Signed out, the visitor goes through login and comes back here; signed in with the
 * invited (verified) address, they see who invites them where, and join.
 */
export function InviteFlow({
  t,
  roles,
  session,
  locale,
}: {
  t: Messages["invite"];
  roles: Messages["account"]["team"]["roles"];
  session: Messages["session"];
  locale: Locale;
}) {
  const link = useFragmentToken();
  // After a login the fragment is gone; the token waits in this tab's storage.
  const token = useMemo(() => (link.kind === "present" ? link.token : link.kind === "missing" ? readPendingInvite() : undefined), [link]);
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<string>();

  useEffect(() => {
    if (!token) return;
    keepPendingInvite(token);
    let live = true;
    previewInvite(token)
      .then(({ invite }) => {
        if (live) setPhase({ kind: "ready", invite });
      })
      .catch((err: unknown) => {
        if (!live) return;
        if (err instanceof ApiError && err.status === 401) return redirectToLogin();
        if (err instanceof ApiError && err.code === "invalid_token") {
          forgetPendingInvite();
          return setPhase({ kind: "invalid" });
        }
        if (err instanceof ApiError && err.code === "invite_email_mismatch") return setPhase({ kind: "mismatch" });
        setPhase({ kind: "failed" });
      });
    return () => {
      live = false;
    };
  }, [token, attempt]);

  async function accept() {
    if (!token || busy) return;
    setBusy(true);
    setAlert(undefined);
    try {
      const { workspace } = await acceptInvite(token);
      forgetPendingInvite();
      rememberWorkspace(workspace.id);
      // A full load: the session is read again, with the workspace just joined.
      window.location.assign(localizePath(locale, "/app"));
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      if (err instanceof ApiError && err.code === "invalid_token") {
        forgetPendingInvite();
        return setPhase({ kind: "invalid" });
      }
      if (err instanceof ApiError && err.code === "invite_email_mismatch") return setPhase({ kind: "mismatch" });
      if (err instanceof ApiError && err.code === "already_member") {
        // Joined already (another invitation meanwhile): this one is used up, the workspace is there.
        forgetPendingInvite();
        return window.location.assign(localizePath(locale, "/app"));
      }
      setAlert(err instanceof ApiError && err.code === "member_limit_reached" ? t.memberLimit : t.failed);
    }
  }

  async function switchAccount() {
    setBusy(true);
    try {
      await logout();
    } catch {
      // busy stays on: the page is left either way.
      // Logged out already, or the session is gone: the login page follows either way.
    }
    clearSignedIn();
    // The token stays in this tab, so the right account comes back to the invitation. A full
    // load, like the logout button's: nothing of the old session may stay in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`${localizePath(locale, "/login")}?return_to=${encodeURIComponent(localizePath(locale, "/invite"))}`);
  }

  if (link.kind === "reading") return null;
  if (!token) {
    return (
      <Notice tone="warning">
        <p>{t.missing}</p>
      </Notice>
    );
  }
  switch (phase.kind) {
    case "loading":
      return (
        <p role="status" className="text-sm text-muted">
          {t.loading}
        </p>
      );
    case "invalid":
      return (
        <Notice tone="warning">
          <p>{t.invalid}</p>
        </Notice>
      );
    case "mismatch":
      return (
        <Notice tone="warning">
          <p>{t.mismatch}</p>
          <div>
            <Button variant="secondary" busy={busy} onClick={() => void switchAccount()}>
              {t.logout}
            </Button>
          </div>
        </Notice>
      );
    case "failed":
      return (
        <div role="alert" className="flex flex-col items-start gap-3 text-sm">
          <p className="font-medium text-danger">{t.failed}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setPhase({ kind: "loading" });
              setAttempt((n) => n + 1);
            }}
          >
            <RotateCw aria-hidden="true" className="size-4" />
            {session.retry}
          </Button>
        </div>
      );
    case "ready": {
      const { invite } = phase;
      const role = roles[invite.role];
      return (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <p className="text-base text-pretty">
              {format(t.summary, { inviter: invite.inviter_email, workspace: format(session.workspaceOf, { owner: invite.owner_email }), role })}
            </p>
            <p className="text-sm text-muted">{format(t.expires, { date: formatDate(invite.expires_at, locale) })}</p>
          </div>
          <Button busy={busy} onClick={() => void accept()}>
            {t.accept}
          </Button>
          <FormAlert message={alert} />
          <TextLink href={localizePath(locale, "/app")} onClick={forgetPendingInvite}>
            {t.decline}
          </TextLink>
        </div>
      );
    }
  }
}
