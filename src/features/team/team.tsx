"use client";

import { RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Section } from "@/features/account/section";
import { redirectToLogin, useOptionalSession } from "@/features/auth/require-session";
import { workspaceLabel } from "@/features/auth/workspaces";
import { format, type Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { ApiError } from "@/lib/api";
import type { User, Workspace } from "@/lib/api/types";
import { getWorkspaceDetail, listInvites, listMembers, manageableRoles, type Invite, type Member } from "./api";
import type { TeamMessages } from "./errors";
import { InviteForm } from "./invite-form";
import { InvitesList } from "./invites-list";
import { MembersSection } from "./members";

type State =
  | { kind: "loading" }
  | { kind: "ready"; members: Member[]; invites: Invite[] | null; seats: number | null }
  | { kind: "error" };

/** The Team tab: the current workspace's members and invitations (backend PLAN item 66). */
export function Team({ t, session, locale }: { t: TeamMessages; session: Messages["session"]; locale: Locale }) {
  // Rendered below <RequireSession>, so the session is loaded; every account has a workspace.
  const loaded = useOptionalSession();
  if (!loaded?.current) return null;
  return <TeamView t={t} session={session} locale={locale} workspace={loaded.current} workspaces={loaded.workspaces} me={loaded.user} />;
}

export function TeamView({
  t,
  session,
  locale,
  workspace,
  workspaces,
  me,
}: {
  t: TeamMessages;
  session: Messages["session"];
  locale: Locale;
  workspace: Workspace;
  workspaces: readonly Workspace[];
  me: User;
}) {
  const wid = workspace.id;
  const roles = manageableRoles(workspace.role);
  const manages = roles.length > 0;
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const abort = new AbortController();
    const { signal } = abort;
    Promise.all([
      listMembers(wid, signal),
      // Only owners and admins see invitations; the plan's seats count members and open invitations.
      manages ? listInvites(wid, signal) : Promise.resolve(null),
      // The seat count is a nicety: without it the page still works.
      manages ? getWorkspaceDetail(wid, signal).catch(() => null) : Promise.resolve(null),
    ])
      .then(([m, i, d]) => {
        if (!signal.aborted) setState({ kind: "ready", members: m.members, invites: i?.invites ?? null, seats: d?.workspace.limits.members ?? null });
      })
      .catch((err: unknown) => {
        if (signal.aborted) return;
        if (err instanceof ApiError && err.status === 401) return redirectToLogin();
        setState({ kind: "error" });
      });
    return () => abort.abort();
  }, [wid, manages, attempt]);

  const description = format(t.membersIntro, { workspace: workspaceLabel(workspace, session) });

  if (state.kind === "loading") {
    return (
      <Section title={t.membersTitle} description={description}>
        <div role="status" aria-busy="true" className="flex flex-col gap-3">
          <span className="sr-only">{session.loading}</span>
          {[0, 1].map((i) => (
            <div key={i} aria-hidden="true" className="h-16 animate-pulse rounded-lg bg-foreground/5" />
          ))}
        </div>
      </Section>
    );
  }
  if (state.kind === "error") {
    return (
      <Section title={t.membersTitle} description={description}>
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

  // Functional updates: a request that ends late applies its change to the lists as they are
  // then, not as they were when it started (an invitation sent while another is revoked stays).
  const setMembers = (next: (members: Member[]) => Member[]) =>
    setState((prev) => (prev.kind === "ready" ? { ...prev, members: next(prev.members) } : prev));
  const setInvites = (next: (invites: Invite[]) => Invite[]) =>
    setState((prev) => (prev.kind === "ready" && prev.invites ? { ...prev, invites: next(prev.invites) } : prev));

  const { members, invites, seats } = state;
  return (
    <>
      <MembersSection
        t={t}
        description={description}
        workspace={workspace}
        workspaces={workspaces}
        me={me}
        members={members}
        roles={roles}
        seats={seats === null || invites === null ? null : { used: members.length + invites.length, limit: seats }}
        locale={locale}
        setMembers={setMembers}
      />
      {invites !== null && (
        <>
          <InviteForm t={t} wid={wid} roles={roles} onInvited={(inv) => setInvites((list) => [...list.filter((i) => i.email !== inv.email), inv])} />
          <InvitesList t={t} locale={locale} wid={wid} invites={invites} setInvites={setInvites} />
        </>
      )}
    </>
  );
}
