"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { FormAlert } from "@/components/form/form-bits";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import { SavedNote, Section } from "@/features/account/section";
import { redirectToLogin } from "@/features/auth/require-session";
import { format } from "@/i18n/config";
import { ApiError } from "@/lib/api";
import type { WorkspaceRole } from "@/lib/api/types";
import { createInvite, type Invite } from "./api";
import { teamError, type TeamMessages } from "./errors";

// The API checks the address; this only catches typos before a round trip.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Invites an address with a role below the caller's own (owners and admins only). */
export function InviteForm({ t, wid, roles, onInvited }: { t: TeamMessages; wid: string; roles: WorkspaceRole[]; onInvited: (invite: Invite) => void }) {
  const helpId = useId();
  const emailRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [role, setRoleChoice] = useState<WorkspaceRole>(roles.includes("editor") ? "editor" : roles[0]);
  const [problem, setProblem] = useState<string>();
  const [alert, setAlert] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const address = email.trim().toLowerCase();
    setNotice(undefined);
    setAlert(undefined);
    if (!EMAIL.test(address)) {
      setProblem(t.errors.email);
      return emailRef.current?.focus();
    }
    setProblem(undefined);
    setBusy(true);
    try {
      const { invite } = await createInvite(wid, { email: address, role });
      onInvited(invite);
      setEmail("");
      setNotice(format(t.sent, { email: invite.email }));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return redirectToLogin();
      const message = teamError(err, t);
      if (err instanceof ApiError && (err.code === "already_member" || err.field === "email")) {
        setProblem(message);
        emailRef.current?.focus();
      } else setAlert(message);
    } finally {
      setBusy(false);
    }
  }

  const help = role === "owner" ? undefined : t.roleHelp[role];
  return (
    <Section title={t.inviteTitle} description={t.inviteIntro}>
      <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        <TextField
          ref={emailRef}
          label={t.email}
          type="email"
          autoComplete="off"
          inputMode="email"
          value={email}
          error={problem}
          aria-invalid={problem ? true : undefined}
          onChange={(e) => setEmail(e.target.value)}
        />
        <div className="flex flex-col gap-1.5">
          <Select stacked label={t.role} value={role} options={roles.map((r) => ({ value: r, label: t.roles[r] }))} onChange={setRoleChoice} />
          {/* What the chosen role may do, read out when the choice changes. */}
          <p id={helpId} aria-live="polite" className="text-sm text-pretty text-muted">
            {help}
          </p>
        </div>
        <div>
          <Button type="submit" busy={busy}>
            {t.send}
          </Button>
        </div>
        <SavedNote message={notice} />
        <FormAlert message={alert} />
      </form>
    </Section>
  );
}
