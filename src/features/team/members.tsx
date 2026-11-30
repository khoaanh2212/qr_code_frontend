"use client";

import { UserMinus } from "lucide-react";
import { useRef, useState } from "react";
import { FormAlert } from "@/components/form/form-bits";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Select } from "@/components/ui/select";
import { SavedNote, Section } from "@/features/account/section";
import { redirectToLogin } from "@/features/auth/require-session";
import { isOwnWorkspace, rememberWorkspace } from "@/features/auth/workspaces";
import { format, localizePath, splitLocale, type Locale } from "@/i18n/config";
import { ApiError } from "@/lib/api";
import type { User, Workspace, WorkspaceRole } from "@/lib/api/types";
import { removeMember, setRole, type Member } from "./api";
import { memberName, teamError, type TeamMessages } from "./errors";

/**
 * The members of the workspace. Owners and admins change the role of members below them and
 * remove them; everyone but the owner can leave.
 */
export function MembersSection({
  t,
  description,
  workspace,
  workspaces,
  me,
  members,
  roles,
  seats,
  locale,
  setMembers,
}: {
  t: TeamMessages;
  description: string;
  workspace: Workspace;
  workspaces: readonly Workspace[];
  me: User;
  members: Member[];
  roles: WorkspaceRole[];
  seats: { used: number; limit: number } | null;
  locale: Locale;
  setMembers: (next: (members: Member[]) => Member[]) => void;
}) {
  const [notice, setNotice] = useState<string>();
  const [alert, setAlert] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [dialogError, setDialogError] = useState<string>();
  const listRef = useRef<HTMLUListElement>(null);
  const number = new Intl.NumberFormat(locale);

  async function changeRole(m: Member, role: WorkspaceRole) {
    if (busy || role === m.role) return;
    setBusy(true);
    setNotice(undefined);
    setAlert(undefined);
    try {
      const { member } = await setRole(workspace.id, m.user_id, role);
      setMembers((list) => list.map((x) => (x.user_id === member.user_id ? member : x)));
      setNotice(format(t.roleChanged, { name: memberName(m), role: t.roles[member.role] }));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      setAlert(teamError(err, t));
    } finally {
      setBusy(false);
    }
  }

  async function confirmRemove() {
    if (!removing || busy) return;
    const target = removing;
    setBusy(true);
    setDialogError(undefined);
    try {
      await removeMember(workspace.id, target.user_id);
      setMembers((list) => list.filter((x) => x.user_id !== target.user_id));
      setNotice(format(t.removed, { name: memberName(target) }));
      setRemoving(null);
      // The row (and the button that opened the dialog) is gone: continue from the list.
      requestAnimationFrame(() => listRef.current?.focus());
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      setDialogError(teamError(err, t));
    } finally {
      setBusy(false);
    }
  }

  async function confirmLeave() {
    if (busy) return;
    setBusy(true);
    setDialogError(undefined);
    try {
      await removeMember(workspace.id, me.id);
      // Back to the account's own workspace, with the session loaded again without this one.
      // busy stays on: the page is left.
      const own = workspaces.find(isOwnWorkspace);
      if (own) rememberWorkspace(own.id);
      window.location.assign(localizePath(splitLocale(window.location.pathname).locale, "/app"));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      setDialogError(teamError(err, t));
      setBusy(false);
    }
  }

  const canManage = (m: Member) => m.user_id !== me.id && roles.includes(m.role);
  const removingName = removing ? memberName(removing) : "";

  return (
    <Section title={t.membersTitle} description={description}>
      {seats && <p className="text-sm text-muted">{format(t.seats, { used: number.format(seats.used), limit: number.format(seats.limit) })}</p>}
      <ul ref={listRef} tabIndex={-1} aria-label={t.membersTitle} className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface outline-none">
        {members.map((m) => {
          const name = memberName(m);
          return (
            <li key={m.user_id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-medium">
                  <span className="break-all">{name}</span>
                  {m.user_id === me.id && <span className="text-xs font-normal text-muted">({t.you})</span>}
                </p>
                {m.display_name && <p className="text-sm break-all text-muted">{m.email}</p>}
              </div>
              {canManage(m) ? (
                <div className="flex items-center gap-1">
                  <Select
                    label={format(t.roleOf, { name })}
                    hideLabel
                    value={m.role}
                    options={roles.map((r) => ({ value: r, label: t.roles[r] }))}
                    onChange={(role) => void changeRole(m, role)}
                  />
                  <IconButton
                    label={format(t.remove, { name })}
                    icon={UserMinus}
                    onClick={() => {
                      setDialogError(undefined);
                      setRemoving(m);
                    }}
                  />
                </div>
              ) : (
                <span className="text-sm text-muted">{t.roles[m.role]}</span>
              )}
            </li>
          );
        })}
      </ul>
      <SavedNote message={notice} />
      <FormAlert message={alert} />
      {roles.length === 0 && <p className="text-sm text-pretty text-muted">{t.manageNote}</p>}
      {workspace.role !== "owner" && (
        <div>
          <Button
            variant="secondary"
            onClick={() => {
              setDialogError(undefined);
              setLeaving(true);
            }}
          >
            {t.leave}
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={removing !== null}
        title={format(t.removeTitle, { name: removingName })}
        confirmLabel={t.removeConfirm}
        cancelLabel={t.cancel}
        busy={busy}
        error={dialogError}
        onConfirm={() => void confirmRemove()}
        onCancel={() => setRemoving(null)}
      >
        <p>{format(t.removeBody, { name: removingName })}</p>
      </ConfirmDialog>
      <ConfirmDialog
        open={leaving}
        title={t.leaveTitle}
        confirmLabel={t.leaveConfirm}
        cancelLabel={t.cancel}
        busy={busy}
        error={dialogError}
        onConfirm={() => void confirmLeave()}
        onCancel={() => setLeaving(false)}
      >
        <p>{t.leaveBody}</p>
      </ConfirmDialog>
    </Section>
  );
}
